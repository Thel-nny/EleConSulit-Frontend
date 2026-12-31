import { api } from "./api";
import { FormatBillMonth, type Bill, type BillStage } from "./TenantBills";

/** The tenant's home screen data: their room, meter summary, readings, and what they mean. */

// ---- API shapes (must match the backend's app/schemas/units.py) -------------------

export type Unit = { id: string; name: string; property_id: string; property_name: string };

export type Forecast = {
  status: "ready" | "insufficient_data";
  mean_php: string | null;
  lower_php: string | null;
  upper_php: string | null;
  period_end: string | null; // "YYYY-MM-DD"
};

export type UnitSummary = {
  unit_id: string;
  /** The meter's value at the latest accepted reading. */
  cumulative_kwh: string | null;
  consumption_today_kwh: string | null;
  reading_at: string | null; // ISO 8601
  reading_status: "fresh" | "stale" | "none";
  /** A newer reading is waiting for review. */
  has_pending_review: boolean;
  forecast: Forecast;
};

export type Reading = {
  id: string;
  captured_at: string;
  reading_kwh: string | null;
  status: string;
  source: "DEVICE" | "FALLBACK_PHOTO" | "MANUAL" | string;
};

export type ReadingsPage = { unit_id: string; from_date: string; to_date: string; readings: Reading[] };

// ---- Calls ------------------------------------------------------------------------

/** The tenant's active room(s). Empty until a join request is approved. */
export function GetUnits(): Promise<Unit[]> {
  return api<Unit[]>("/v1/units");
}

export function GetUnitSummary(unitId: string): Promise<UnitSummary> {
  return api<UnitSummary>(`/v1/units/${encodeURIComponent(unitId)}/summary`);
}

/** Accepted readings between two Manila days (inclusive), newest first. */
export function GetReadings(unitId: string, from: string, to: string): Promise<ReadingsPage> {
  const query = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  return api<ReadingsPage>(`/v1/units/${encodeURIComponent(unitId)}/readings?${query}`);
}

// ---- Days ("YYYY-MM-DD", counted in UTC so daylight saving never shifts them) -----

function DayToUtc(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function UtcToDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function AddDays(day: string, days: number): string {
  return UtcToDay(DayToUtc(day) + days * 86_400_000);
}

/** Whole days from `a` to `b` (negative if b is earlier). */
export function DaysBetween(a: string, b: string): number {
  return Math.round((DayToUtc(b) - DayToUtc(a)) / 86_400_000);
}

export function MonthStart(day: string): string {
  return `${day.slice(0, 8)}01`;
}

export function MonthEnd(day: string): string {
  const [y, m] = day.split("-").map(Number);
  return UtcToDay(Date.UTC(y, m, 0));
}

/** Same day `months` months later, clamped to the month's length (Mar 31 - 1 month = Feb 28). */
export function AddMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return UtcToDay(first.getTime());
}

/** The Manila calendar day of an ISO timestamp. */
export function ManilaDayOf(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

/** "Dec 11" */
export function ShortDay(day: string): string {
  return new Date(DayToUtc(day)).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** "Wed" */
function Weekday(day: string): string {
  return new Date(DayToUtc(day)).toLocaleDateString("en-PH", { weekday: "short", timeZone: "UTC" });
}

/** "Dec" */
function MonthName(day: string): string {
  return new Date(DayToUtc(day)).toLocaleDateString("en-PH", { month: "short", timeZone: "UTC" });
}

/** "6:02 AM" in Manila time. */
export function ManilaTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
}

/** "64.4" */
export function FormatKwh(kwh: number, digits = 1): string {
  return kwh.toLocaleString("en-PH", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// ---- Billing period -------------------------------------------------------------

export type BillingPeriod = {
  start: string;
  end: string;
  /** Today is day `day` of `length`. */
  day: number;
  length: number;
  daysLeft: number;
};

/** Bills that still count: a corrected bill replaces (SUPERSEDED) the old one. */
export function CurrentBills(bills: Bill[]): Bill[] {
  return bills
    .filter((b) => b.is_latest_version && b.status !== "SUPERSEDED")
    .sort((a, b) => (a.period_end < b.period_end ? 1 : -1));
}

/**
 * The period being used now: from the day after the last billed period (else the
 * 1st of the month) to the forecast's period end (else the end of the month).
 */
export function CurrentPeriod(today: string, bills: Bill[], forecast?: Forecast): BillingPeriod {
  const lastBilled = CurrentBills(bills).find((b) => b.period_end < today);
  let start = lastBilled ? AddDays(lastBilled.period_end, 1) : MonthStart(today);
  if (start > today) start = MonthStart(today);
  let end = forecast?.period_end && forecast.period_end >= today ? forecast.period_end : MonthEnd(today);
  if (end < start) end = MonthEnd(today);
  return {
    start,
    end,
    day: DaysBetween(start, today) + 1,
    length: DaysBetween(start, end) + 1,
    daysLeft: DaysBetween(today, end),
  };
}

// ---- Usage from readings ----------------------------------------------------------

/** The meter's last value of each day that has a reading, oldest day first. */
type DayEnds = { days: string[]; kwh: Map<string, number> };

function EndOfDayReadings(readings: Reading[]): DayEnds {
  const kwh = new Map<string, number>();
  // Newest first: the first value seen for a day is that day's last reading.
  for (const r of readings) {
    if (r.reading_kwh === null) continue;
    const day = ManilaDayOf(r.captured_at);
    if (!kwh.has(day)) kwh.set(day, Number(r.reading_kwh));
  }
  return { days: [...kwh.keys()].sort(), kwh };
}

/** The meter's value at the end of `day`: its last reading on or before that day. */
function MeterAt(ends: DayEnds, day: string): { day: string; kwh: number } | null {
  for (let i = ends.days.length - 1; i >= 0; i--) {
    if (ends.days[i] <= day) return { day: ends.days[i], kwh: ends.kwh.get(ends.days[i])! };
  }
  return null;
}

/** kWh used from the start of `from` to the end of `to`, or null without readings at both ends. */
function UsedBetween(ends: DayEnds, from: string, to: string): number | null {
  const before = MeterAt(ends, AddDays(from, -1));
  const after = MeterAt(ends, to);
  if (!before || !after || after.day < from) return null;
  return Math.max(0, after.kwh - before.kwh);
}

export type DayBar = { day: string; label: string; kwh: number | null; isToday: boolean };
export type MonthBar = { month: string; label: string; kwh: number | null; isPartial: boolean };

export type Usage = {
  /** kWh used this period, up to the latest reading. */
  usedKwh: number | null;
  /** kWh used over the same number of days last period, to compare. */
  lastPeriodSoFarKwh: number | null;
  week: DayBar[];
  months: MonthBar[];
};

export function ComputeUsage(
  today: string,
  period: BillingPeriod,
  readings: Reading[],
  latestKwh: number | null,
  bills: Bill[],
): Usage {
  const ends = EndOfDayReadings(readings);

  // Where this period started: the last reading before it, else the last bill's closing reading.
  const lastBilled = CurrentBills(bills).find((b) => b.period_end < period.start);
  const baseline =
    MeterAt(ends, AddDays(period.start, -1))?.kwh ??
    (lastBilled ? Number(lastBilled.current_reading_kwh) : null) ??
    (ends.days.length > 0 ? ends.kwh.get(ends.days[0])! : null);
  const usedKwh = latestKwh !== null && baseline !== null ? Math.max(0, latestKwh - baseline) : null;

  const lastPeriodSoFarKwh = UsedBetween(ends, AddMonths(period.start, -1), AddMonths(today, -1));

  const week: DayBar[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = AddDays(today, -i);
    const has = ends.kwh.has(day);
    week.push({
      day,
      label: i === 0 ? "Today" : Weekday(day),
      kwh: has ? UsedBetween(ends, day, day) : null,
      isToday: i === 0,
    });
  }

  const months: MonthBar[] = [];
  for (let i = 5; i >= 0; i--) {
    const month = AddMonths(MonthStart(today), -i);
    months.push({
      month,
      label: MonthName(month),
      kwh: UsedBetween(ends, month, i === 0 ? today : MonthEnd(month)),
      isPartial: i === 0,
    });
  }

  return { usedKwh, lastPeriodSoFarKwh, week, months };
}

/** A short saving tip from this week's usage, or null with too few days to say anything. */
export function UsageTip(week: DayBar[]): { title: string; body: string } | null {
  const full = week.filter((d) => !d.isToday && d.kwh !== null) as (DayBar & { kwh: number })[];
  if (full.length < 3) return null;
  const average = full.reduce((sum, d) => sum + d.kwh, 0) / full.length;
  const top = full.reduce((a, b) => (b.kwh > a.kwh ? b : a));
  if (average > 0 && top.kwh > average * 1.25) {
    const percent = Math.round((top.kwh / average - 1) * 100);
    return {
      title: `${Weekday(top.day)} used the most`,
      body: `${FormatKwh(top.kwh)} kWh on ${ShortDay(top.day)}, ${percent}% more than your daily average of ${FormatKwh(average)} kWh. Days like that are where turning off the aircon or fan a little earlier saves the most.`,
    };
  }
  return {
    title: "Your usage is steady",
    body: `About ${FormatKwh(average)} kWh a day this week. Unplugging chargers and appliances you aren't using keeps it there.`,
  };
}

// ---- Notifications (worked out from bills and the meter; nothing is stored) ------

export type Notice = {
  id: string;
  icon: "clock" | "alert-circle" | "check-circle" | "file-text" | "camera" | "wifi-off" | "send";
  tone: "tint" | "warm" | "solid" | "energy";
  title: string;
  body: string;
  /** Manila day it is about, for sorting and "Today". */
  day: string;
  /** Needs the tenant to do something, or to know now: lights the bell. */
  urgent: boolean;
};

export function DeriveNotices(
  today: string,
  bills: Bill[],
  latestStage: BillStage | null,
  summary: UnitSummary | undefined,
): Notice[] {
  const notices: Notice[] = [];
  const current = CurrentBills(bills);
  const latest = current[0];

  if (latest && latestStage) {
    const month = FormatBillMonth(latest);
    if (latestStage === "TO_PAY" && latest.due_date) {
      const days = DaysBetween(today, latest.due_date);
      notices.push({
        id: `due-${latest.id}`,
        icon: "clock",
        tone: "energy",
        title: days === 0 ? "Bill due today" : days === 1 ? "Bill due tomorrow" : `Bill due in ${days} days`,
        body: `Your ${month} bill is due ${ShortDay(latest.due_date)}.`,
        day: today,
        urgent: days <= 3,
      });
    } else if (latestStage === "OVERDUE" && latest.due_date) {
      notices.push({
        id: `overdue-${latest.id}`,
        icon: "alert-circle",
        tone: "warm",
        title: "Bill overdue",
        body: `Your ${month} bill was due ${ShortDay(latest.due_date)}. Pay and upload your proof.`,
        day: today,
        urgent: true,
      });
    } else if (latestStage === "PROOF_SENT") {
      notices.push({
        id: `proof-${latest.id}`,
        icon: "send",
        tone: "tint",
        title: "Proof sent",
        body: `Your landlord is checking your payment for ${month}.`,
        day: today,
        urgent: false,
      });
    } else if (latestStage === "PAID") {
      notices.push({
        id: `paid-${latest.id}`,
        icon: "check-circle",
        tone: "solid",
        title: "Payment confirmed",
        body: `Your landlord confirmed your ${month} payment.`,
        day: latest.sent_at ? ManilaDayOf(latest.sent_at) : today,
        urgent: false,
      });
    }
  }

  for (const bill of current) {
    if (!bill.sent_at) continue;
    const day = ManilaDayOf(bill.sent_at);
    if (DaysBetween(day, today) > 45) continue;
    notices.push({
      id: `sent-${bill.id}`,
      icon: "file-text",
      tone: "tint",
      title: `Your ${FormatBillMonth(bill)} bill is ready`,
      body: `${FormatKwh(Number(bill.total_kwh))} kWh. Tap Billing to see the breakdown.`,
      day,
      urgent: false,
    });
  }

  if (summary?.has_pending_review) {
    notices.push({
      id: "review",
      icon: "camera",
      tone: "energy",
      title: "Reading being checked",
      body: "Your newest meter reading is being checked. It won't count toward a bill until it's confirmed.",
      day: today,
      urgent: true,
    });
  }
  if (summary?.reading_status === "stale" && summary.reading_at) {
    notices.push({
      id: "stale",
      icon: "wifi-off",
      tone: "warm",
      title: "No new meter reading",
      body: `The last reading was ${ShortDay(ManilaDayOf(summary.reading_at))}, ${ManilaTime(summary.reading_at)}. Ask your landlord to check the meter camera.`,
      day: today,
      urgent: false,
    });
  }

  return notices.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : Number(b.urgent) - Number(a.urgent)));
}
