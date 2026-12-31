import { api } from "./api";
import { dayAfter, daysInMonth, isoDay, splitDay } from "./dates";
import { ManilaToday } from "./TenantBills";

/**
 * A property's billing cycles (backend: BillingPeriod, app/services/billing_cycles.py).
 * A cycle's dates come from the property's saved cutoff day, and its rate from the
 * saved utility provider, at the moment the cycle is prepared.
 */

export type BillingCycle = {
  id: string;
  property_id: string;
  start_date: string; // "YYYY-MM-DD", inclusive
  end_date: string; // the cutoff day, inclusive
  status: "OPEN" | "AWAITING_MAIN_BILL" | "BILLED";
  can_manage: boolean;
  provider: string;
  rate_per_kwh: string | null;
  rate_source: "main_bill" | "utility_rate" | null;
  rooms_included: number;
  bills_total: number;
  bills_paid: number;
  due_date: string | null;
};

export const cycleKeys = { list: (propertyId: string) => ["landlord", "billing-periods", propertyId] as const };

export const getCycles = (propertyId: string) =>
  api<BillingCycle[]>(`/v1/properties/${encodeURIComponent(propertyId)}/billing-periods`);

export type CycleDates = { start_date: string; end_date: string };

export const prepareNextCycle = (propertyId: string, dates: CycleDates) =>
  api<BillingCycle>(`/v1/properties/${encodeURIComponent(propertyId)}/billing-periods`, {
    method: "POST",
    body: JSON.stringify(dates),
  });

export const updateCycle = (cycleId: string, dates: CycleDates) =>
  api<BillingCycle>(`/v1/billing-periods/${encodeURIComponent(cycleId)}`, {
    method: "PATCH",
    body: JSON.stringify(dates),
  });

export const removeCycle = (cycleId: string) =>
  api<void>(`/v1/billing-periods/${encodeURIComponent(cycleId)}`, { method: "DELETE" });

export const scheduleYear = (propertyId: string, periods: CycleDates[]) =>
  api<BillingCycle[]>(`/v1/properties/${encodeURIComponent(propertyId)}/billing-periods/year-schedule`, {
    method: "POST",
    body: JSON.stringify({ periods }),
  });

export function monthEnd(day: string): string {
  const { year, month } = splitDay(day)!;
  return isoDay(year, month, daysInMonth(year, month));
}

/** Append whole calendar months through December, with a partial first month if needed. */
export function remainingYearCycles(start: string, today: string): CycleDates[] {
  const lastDay = `${today.slice(0, 4)}-12-31`;
  const periods: CycleDates[] = [];
  for (let day = start; day <= lastDay;) {
    const end = monthEnd(day);
    periods.push({ start_date: day, end_date: end });
    day = dayAfter(end);
  }
  return periods;
}

/** Closes a cycle after its cutoff; returns the next cycle. */
export const recordMainBill = (cycleId: string, amount: string, kwh: string) =>
  api<BillingCycle>(`/v1/billing-periods/${encodeURIComponent(cycleId)}/main-bill`, {
    method: "PUT",
    body: JSON.stringify({ main_bill_amount: amount, main_meter_kwh: kwh }),
  });

export const closeCycle = (cycleId: string) =>
  api<BillingCycle>(`/v1/billing-periods/${encodeURIComponent(cycleId)}/close`, { method: "POST" });

// ---- What a cycle is "right now" ---------------------------------------------------------

export type CycleStage =
  | "SCHEDULED" // starts in the future
  | "CURRENT" // readings being collected
  | "READY_TO_CLOSE" // cutoff passed, still open
  | "AWAITING_BILL" // closed, waiting for the main-meter bill
  | "COLLECTING" // billed, some bills unpaid
  | "COMPLETED"; // billed and fully paid

export function cycleStage(c: BillingCycle, today = ManilaToday()): CycleStage {
  if (c.status === "BILLED") return c.bills_total > 0 && c.bills_paid >= c.bills_total ? "COMPLETED" : "COLLECTING";
  if (c.status === "AWAITING_MAIN_BILL") return "AWAITING_BILL";
  if (c.start_date > today) return "SCHEDULED";
  return c.end_date < today ? "READY_TO_CLOSE" : "CURRENT";
}

/** The cycle shown in the big card: the open one that has started (oldest first). */
export function currentCycle(cycles: BillingCycle[], today = ManilaToday()): BillingCycle | null {
  const open = cycles.filter((c) => c.status === "OPEN" && c.start_date <= today);
  return open.sort((a, b) => a.start_date.localeCompare(b.start_date))[0] ?? null;
}

export function cycleTiming(cycle: CycleDates, today: string): "Current" | "Upcoming" | "Previous" {
  if (cycle.start_date > today) return "Upcoming";
  return cycle.end_date < today ? "Previous" : "Current";
}

export function latestCycle(cycles: BillingCycle[]) {
  return cycles.reduce<BillingCycle | undefined>((latest, cycle) =>
    !latest || cycle.end_date > latest.end_date ? cycle : latest, undefined);
}

/** Picker order: current, soonest upcoming, then most recent previous. */
export function orderCycleChoices(cycles: BillingCycle[], today: string): BillingCycle[] {
  const rank = { Current: 0, Upcoming: 1, Previous: 2 };
  return [...cycles].sort((a, b) => {
    const aTiming = cycleTiming(a, today);
    const bTiming = cycleTiming(b, today);
    if (aTiming !== bTiming) return rank[aTiming] - rank[bTiming];
    return aTiming === "Previous"
      ? b.end_date.localeCompare(a.end_date)
      : a.start_date.localeCompare(b.start_date);
  });
}

export const STAGE_LABEL: Record<CycleStage, string> = {
  SCHEDULED: "Scheduled",
  CURRENT: "Current",
  READY_TO_CLOSE: "Ready to close",
  AWAITING_BILL: "Awaiting bill",
  COLLECTING: "Collecting",
  COMPLETED: "Completed",
};

/** "Readings ongoing", "3 of 5 paid"… */
export function collectionLabel(c: BillingCycle, stage: CycleStage): string {
  switch (stage) {
    case "SCHEDULED":
      return "Not started";
    case "CURRENT":
      return "Readings ongoing";
    case "READY_TO_CLOSE":
      return "Cutoff passed";
    case "AWAITING_BILL":
      return "Enter main bill";
    default:
      return `${c.bills_paid} of ${c.bills_total} paid`;
  }
}

/** The small line under a cycle's title. */
export function cycleSubtitle(c: BillingCycle, stage: CycleStage): string {
  if (stage === "SCHEDULED") return `Starts ${shortDay(c.start_date)}`;
  if (c.due_date) return `Due ${shortDay(c.due_date)}`;
  if (stage === "AWAITING_BILL") return `Closed after ${shortDay(c.end_date)}`;
  return `Cutoff ${shortDay(c.end_date)}`;
}

// ---- Formatting --------------------------------------------------------------------------

function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const monthName = (d: Date) => d.toLocaleString("en-US", { month: "long" });

/** "July 12" */
export function shortDay(day: string): string {
  const d = parseDay(day);
  return `${monthName(d)} ${d.getDate()}`;
}

/**
 * "June 1–30, 2025" (one month: full name, as in the design). Across two months the
 * names are shortened so the title stays as compact: "Nov 26 – Dec 25, 2026",
 * "Dec 16, 2025 – Jan 15, 2026".
 */
export function cycleTitle(c: Pick<BillingCycle, "start_date" | "end_date">): string {
  const s = parseDay(c.start_date);
  const e = parseDay(c.end_date);
  const short = (d: Date) => d.toLocaleString("en-US", { month: "short" });
  if (s.getFullYear() !== e.getFullYear()) {
    return `${short(s)} ${s.getDate()}, ${s.getFullYear()} – ${short(e)} ${e.getDate()}, ${e.getFullYear()}`;
  }
  if (s.getMonth() === e.getMonth()) return `${monthName(s)} ${s.getDate()}–${e.getDate()}, ${e.getFullYear()}`;
  return `${short(s)} ${s.getDate()} – ${short(e)} ${e.getDate()}, ${e.getFullYear()}`;
}

/** "₱12.38 / kWh" (keeps up to 4 decimals: provider rates are like 14.2537). */
export function formatRate(rate: string | null): string {
  if (rate === null) return "No rate yet";
  const value = Number(rate).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return `₱${value} / kWh`;
}
