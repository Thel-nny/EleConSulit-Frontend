import { api } from "./api";
import type { BillingCycle } from "./billingCycles";

/**
 * Landlord bill composer. Each room's submeter is read by an ESP32-CAM: it photographs
 * the meter's display and OCR turns the digits into a kWh reading. From those readings,
 * the landlord's rate and overhead reasons, every room gets its own bill.
 *
 * Backend: GET /v1/billing-periods/{id}/readings and POST /v1/billing-periods/{id}/bills
 * (EleConSulit-Backend app/services/bill_issuing.py).
 */

// ---- Shapes (as the backend sends them) --------------------------------------------

/** One room's OCR readings for the cycle, plus who lives there. */
export type UnitReading = {
  unit_id: string;
  assignment_id: string;
  period_start?: string;
  period_end?: string;
  unit_name: string;
  tenant_name: string;
  /** The tenant's mobile, if they added one. */
  tenant_contact: string | null;
  /** Reading at the start of the cycle (kWh). */
  previous_kwh: number | null;
  /** Reading at the cutoff date (kWh), from the ESP32-CAM's OCR. null if none came in. */
  current_kwh: number | null;
  /** When the camera took the cutoff photo. ISO 8601. */
  captured_at: string | null;
  /** Why a reading is missing, e.g. "The camera couldn't read the digits." */
  reading_error: string | null;
  /** Whether this room's bill for the cycle has been sent. */
  bill_status: "NOT_SENT" | "SENT" | "DRAFT" | "PENDING_READING";
  bill_id: string | null;
};

export type CycleReadings = {
  cycle_id: string;
  start_date: string; // "YYYY-MM-DD"
  end_date: string; // cutoff date
  /**
   * The day the latest readings are from: the cutoff once it has passed, else today.
   * Billing before the cutoff bills up to this day.
   */
  reading_date: string;
  provider: string;
  /** The utility provider's rate, â‚±/kWh, as a string like the rest of the API. */
  provider_rate: string | null;
  units: UnitReading[];
};

export const readingKeys = { cycle: (cycleId: string) => ["landlord", "cycle-readings", cycleId] as const };

// ---- Calls -------------------------------------------------------------------------------

/** The API sends kWh as strings ("1100.000"); the screens work with numbers. */
type UnitReadingJson = Omit<UnitReading, "previous_kwh" | "current_kwh"> & {
  previous_kwh: string | null;
  current_kwh: string | null;
};
type CycleReadingsJson = Omit<CycleReadings, "units"> & { units: UnitReadingJson[] };

const num = (v: string | null) => (v === null ? null : Number(v));

export const refreshDrafts = (cycleId: string) =>
  api<CycleReadingsJson>(`/v1/billing-periods/${encodeURIComponent(cycleId)}/drafts`, { method: "POST" });

export async function getCycleReadings(cycle: BillingCycle): Promise<CycleReadings> {
  const data = await api<CycleReadingsJson>(`/v1/billing-periods/${encodeURIComponent(cycle.id)}/readings`);
  return {
    ...data,
    units: data.units.map((u) => ({ ...u, previous_kwh: num(u.previous_kwh), current_kwh: num(u.current_kwh) })),
  };
}

export type IssuedBill = { unit_id: string; bill_id: string; total_amount: string };

/**
 * Sends bills in one request: all go through or none do. They share the rate, reasons
 * and due date; each carries its room's readings (the server saves a typed reading
 * that differs from the camera's as a manual, audit-logged reading).
 */
export function issueBills(cycleId: string, bills: BillPreview[]): Promise<IssuedBill[]> {
  const first = bills[0];
  return api<IssuedBill[]>(`/v1/billing-periods/${encodeURIComponent(cycleId)}/bills`, {
    method: "POST",
    body: JSON.stringify({
      landlord_rate: String(first.landlordRate),
      provider_rate: first.providerRate === null ? null : String(first.providerRate),
      due_date: first.dueDate,
      overheads: first.overheads.map((o) => ({
        reason: o.reason,
      })),
      bills: bills.map((b) => ({
        unit_id: b.unit.unit_id,
        assignment_id: b.unit.assignment_id,
        previous_kwh: String(b.previousKwh),
        current_kwh: String(b.currentKwh),
      })),
    }),
  });
}

/** Sends one room's bill. */
export const issueBill = (cycleId: string, bill: BillPreview) => issueBills(cycleId, [bill]);

/** Where a room stands for this cycle. */
export type RoomBillStage = "SENT" | "READY" | "NEEDS_READING";

export function finalizedBillId(unit: UnitReading) {
  return unit.bill_status === "SENT" ? unit.bill_id : null;
}

export function roomBillStage(u: UnitReading): RoomBillStage {
  if (u.bill_status === "SENT") return "SENT";
  if (u.bill_status === "PENDING_READING" || u.current_kwh === null || u.previous_kwh === null || u.current_kwh < u.previous_kwh) return "NEEDS_READING";
  return "READY";
}

/** kWh used by a room according to the camera, or null if it can't be computed. */
export function ocrConsumed(u: UnitReading): number | null {
  return consumedKwh(readingInput(u));
}

/** True while the cycle's cutoff hasn't come yet (bills would be prepared early). */
export const isEarly = (data: Pick<CycleReadings, "reading_date" | "end_date">) => data.reading_date < data.end_date;

/** "Dec 15, 8:02 AM" */
export const formatCapture = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });


//input of overhead by the landlord

export const MAX_OVERHEADS = 5;
export const OVERHEAD_REASON_MAX = 20;

export type OverheadCost = {
  key: string;
  /** Short reason, at most OVERHEAD_REASON_MAX characters. */
  reason: string;
};

/** Typed text for the whole cycle (shared by all rooms). */
export type BillTerms = {
  providerRate: string;
  landlordRate: string;
  overheads: OverheadCost[];
  dueDate: string;
};

/** Typed meter readings for one room. */
export type ReadingInput = { previous: string; current: string };

export const readingInput = (u: UnitReading): ReadingInput => ({
  previous: u.previous_kwh === null ? "" : String(u.previous_kwh),
  current: u.current_kwh === null ? "" : String(u.current_kwh),
});

let nextKey = 0;
export const newOverhead = (): OverheadCost => ({ key: `oh-${nextKey++}`, reason: "" });

/**
 * Keeps only what a positive decimal can be: digits and one dot, at most `decimals`
 * places. A minus sign or letters can't get in, so values are never negative.
 */
export function decimalInput(text: string, decimals = 4): string {
  const clean = text.replace(/[^\d.]/g, "");
  const [whole, ...rest] = clean.split(".");
  if (rest.length === 0) return whole;
  return `${whole}.${rest.join("").slice(0, decimals)}`;
}

/** Allow an empty field and a trailing decimal point while typing. */
export const isLandlordRateInput = (text: string) => /^\d{0,2}(?:\.\d{0,2})?$/.test(text);

export const validLandlordRate = (text: string) => isLandlordRateInput(text) && Number(text) > 0;

/** A number from typed text, or null if blank or not a number. */
export function toNumber(text: string): number | null {
  if (text.trim() === "" || text === ".") return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** True for a real calendar day in "YYYY-MM-DD". */
export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Overhead rows that have a reason, trimmed. Blank rows are dropped. */
export const filledOverheads = (rows: OverheadCost[]) =>
  rows.map((r) => ({ ...r, reason: r.reason.trim() })).filter((r) => r.reason !== "");

// ---- Checking and computing --------------------------------------------------------------

export type BillErrors = Partial<Record<"previous" | "current" | "providerRate" | "landlordRate" | "dueDate", string>>;

export function correctedReadingError(input: string, previous: string | null): string | undefined {
  if (!input.trim()) return "Enter a corrected meter reading.";
  if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(input.trim())) {
    return "Use up to 9 digits and up to 3 decimal places.";
  }
  const minimum = previous == null ? null : toNumber(previous);
  if (minimum === null) return "Previous reading unavailable. Reload the bill.";
  if (Number(input) < minimum) return `Enter at least ${previous} kWh (the previous reading).`;
}

/** Problems to show under each field. Blank required fields stay quiet until typed in. */
export function checkBill(terms: BillTerms, reading: ReadingInput, cutoff: string): BillErrors {
  const errors: BillErrors = {};
  const prev = toNumber(reading.previous);
  const curr = toNumber(reading.current);

  if (reading.previous !== "" && prev === null) errors.previous = "Enter a valid reading.";
  if (reading.current !== "" && curr === null) errors.current = "Enter a valid reading.";
  if (prev !== null && curr !== null && curr < prev) {
    errors.current = "The current reading can't be lower than the previous one.";
  }

  if (terms.providerRate !== "" && toNumber(terms.providerRate) === null) errors.providerRate = "Enter a valid rate.";
  if (terms.landlordRate !== "" && !validLandlordRate(terms.landlordRate)) {
    errors.landlordRate = "Enter â‚±0.01 to â‚±99.99 per kWh.";
  }

  if (terms.dueDate.length === 10) {
    if (!isDay(terms.dueDate)) errors.dueDate = "That date doesn't exist.";
    else if (terms.dueDate <= cutoff) errors.dueDate = "Pick a due date after the billing period ends.";
  } else if (terms.dueDate !== "") {
    errors.dueDate = "Pick the due date from the calendar.";
  }
  return errors;
}

/** Everything the preview and the tenant's receipt show. */
export type BillPreview = {
  unit: UnitReading;
  startDate: string;
  endDate: string;
  provider: string;
  previousKwh: number;
  currentKwh: number;
  consumedKwh: number;
  providerRate: number | null;
  landlordRate: number;
  overheads: { reason: string }[];
  total: number;
  dueDate: string;
};

/** kWh used, preserving all three meter decimals. */
export function consumedKwh(reading: ReadingInput): number | null {
  const prev = toNumber(reading.previous);
  const curr = toNumber(reading.current);
  if (prev === null || curr === null || curr < prev) return null;
  return (Math.round(curr * 1000) - Math.round(prev * 1000)) / 1000;
}

/** The bill, or null while something required is missing or wrong. */
export function buildPreview(
  data: CycleReadings,
  unit: UnitReading,
  terms: BillTerms,
  reading: ReadingInput,
): BillPreview | null {
  if (unit.bill_status === "PENDING_READING") return null;
  const errors = checkBill(terms, reading, data.reading_date);
  const consumed = consumedKwh(reading);
  const landlordRate = toNumber(terms.landlordRate);
  if (Object.keys(errors).length > 0 || consumed === null || !landlordRate || !isDay(terms.dueDate)) return null;

  return {
    unit,
    startDate: unit.period_start ?? data.start_date,
    // Billed before the cutoff: the period ends on the latest reading's day.
    endDate: unit.period_end ?? data.reading_date,
    provider: data.provider,
    previousKwh: toNumber(reading.previous)!,
    currentKwh: toNumber(reading.current)!,
    consumedKwh: consumed,
    providerRate: toNumber(terms.providerRate),
    landlordRate,
    overheads: filledOverheads(terms.overheads).map(({ reason }) => ({ reason })),
    // Convert milli-kWh x ten-thousandths of a peso to centavos, rounding half up.
    total: Math.round((Math.round(consumed * 1000) * Math.round(landlordRate * 10000)) / 100000) / 100,
    dueDate: terms.dueDate,
  };
}

/** Show the "explain your rate" note: landlord charges more and gave no reason. */
export function needsRateReason(terms: BillTerms): boolean {
  const mine = toNumber(terms.landlordRate);
  const theirs = toNumber(terms.providerRate);
  return mine !== null && theirs !== null && mine > theirs && filledOverheads(terms.overheads).length === 0;
}

/** "128.50 kWh" */
export const formatKwh = (n: number) =>
  `${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 3 })} kWh`;
