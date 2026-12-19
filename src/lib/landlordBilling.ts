import type { BillingCycle } from "./billingCycles";

/**
 * Landlord bill composer. Each room's submeter is read by an ESP32-CAM: it photographs
 * the meter's display and OCR turns the digits into a kWh reading. From those readings,
 * the landlord's rate and overhead reasons, every room gets its own bill.
 *
 * The readings are MOCKED for now. When the backend is ready, replace the bodies of:
 *   getCycleReadings() → api<CycleReadings>(`/v1/billing-periods/${id}/readings`)
 *   issueBill()        → api(`/v1/billing-periods/${id}/bills`, { method: "POST", body })
 * Nothing else has to change.
 */

// ---- Shapes (as the backend should send them) --------------------------------------------

/** One room's OCR readings for the cycle, plus who lives there. */
export type UnitReading = {
  unit_id: string;
  unit_name: string;
  tenant_name: string;
  tenant_contact: string;
  /** Reading at the start of the cycle (kWh). */
  previous_kwh: number | null;
  /** Reading at the cutoff date (kWh), from the ESP32-CAM's OCR. null if none came in. */
  current_kwh: number | null;
  /** When the camera took the cutoff photo. ISO 8601. */
  captured_at: string | null;
  /** Why a reading is missing, e.g. "The camera couldn't read the digits." */
  reading_error: string | null;
  /** Whether this room's bill for the cycle has been sent. */
  bill_status: "NOT_SENT" | "SENT";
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
  /** The utility provider's rate, ₱/kWh, as a string like the rest of the API. */
  provider_rate: string | null;
  units: UnitReading[];
};

export const readingKeys = { cycle: (cycleId: string) => ["landlord", "cycle-readings", cycleId] as const };

// ---- Mock ESP32-CAM OCR data -------------------------------------------------------------

/** Flip to true to see the screens' error state. */
const MOCK_FAIL = false;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Mock "database" of sent bills: cycle id → room ids. Lost when the app reloads. */
const mockSent = new Map<string, Set<string>>();

/** The cutoff-morning photo time, e.g. 2026-12-15 08:02 Manila. */
const photoAt = (day: string, time: string) => `${day}T${time}:00+08:00`;

export async function getCycleReadings(cycle: BillingCycle): Promise<CycleReadings> {
  await wait(600);
  if (MOCK_FAIL) throw new Error("Couldn't load the meter readings. Check that the ESP32 cameras are online and try again.");
  const sent = mockSent.get(cycle.id) ?? new Set<string>();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }); // "YYYY-MM-DD"
  const day = cycle.end_date < today ? cycle.end_date : today;
  const units: Omit<UnitReading, "bill_status">[] = [
    {
      unit_id: "mock-a1",
      unit_name: "Room A1",
      tenant_name: "Juan Dela Cruz",
      tenant_contact: "0917 123 4567",
      previous_kwh: 1520.4,
      current_kwh: 1648.9,
      captured_at: photoAt(day, "08:02"),
      reading_error: null,
    },
    {
      unit_id: "mock-a2",
      unit_name: "Room A2",
      tenant_name: "Maria Santos",
      tenant_contact: "0998 765 4321",
      previous_kwh: 980.15,
      current_kwh: 1072.6,
      captured_at: photoAt(day, "08:04"),
      reading_error: null,
    },
    {
      unit_id: "mock-a3",
      unit_name: "Room A3",
      tenant_name: "Ana Villanueva",
      tenant_contact: "0927 300 1188",
      previous_kwh: 455.8,
      current_kwh: 512.35,
      captured_at: photoAt(day, "08:05"),
      reading_error: null,
    },
    {
      unit_id: "mock-b1",
      unit_name: "Room B1",
      tenant_name: "Carlo Reyes",
      tenant_contact: "0920 555 0199",
      previous_kwh: 2210,
      current_kwh: null,
      captured_at: null,
      reading_error: "The camera couldn't read the meter's digits at the cutoff.",
    },
  ];
  return {
    cycle_id: cycle.id,
    start_date: cycle.start_date,
    end_date: cycle.end_date,
    reading_date: day,
    provider: cycle.provider,
    provider_rate: cycle.rate_per_kwh ?? "12.3456",
    units: units.map((u) => ({ ...u, bill_status: sent.has(u.unit_id) ? "SENT" : "NOT_SENT" })),
  };
}

/** Sends one room's bill to its tenant. Mocked: remembers it as sent. */
export async function issueBill(cycleId: string, bill: BillPreview): Promise<{ bill_id: string }> {
  await wait(800);
  const sent = mockSent.get(cycleId) ?? new Set<string>();
  sent.add(bill.unit.unit_id);
  mockSent.set(cycleId, sent);
  return { bill_id: `mock-${bill.unit.unit_id}-${Date.now()}` };
}

/** Sends several rooms' bills, one by one. Returns the rooms that went through. */
export async function issueBills(cycleId: string, bills: BillPreview[]): Promise<string[]> {
  const done: string[] = [];
  for (const bill of bills) {
    await issueBill(cycleId, bill);
    done.push(bill.unit.unit_id);
  }
  return done;
}

/** Where a room stands for this cycle. */
export type RoomBillStage = "SENT" | "READY" | "NEEDS_READING";

export function roomBillStage(u: UnitReading): RoomBillStage {
  if (u.bill_status === "SENT") return "SENT";
  if (u.current_kwh === null || u.previous_kwh === null || u.current_kwh < u.previous_kwh) return "NEEDS_READING";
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

// ---- The landlord's input ----------------------------------------------------------------

export const MAX_OVERHEADS = 5;
export const OVERHEAD_REASON_MAX = 20;

export type OverheadCost = {
  key: string;
  /** Short reason, at most OVERHEAD_REASON_MAX characters. */
  reason: string;
  /** Optional ₱/kWh this reason adds, typed text. */
  amount: string;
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
export const newOverhead = (): OverheadCost => ({ key: `oh-${nextKey++}`, reason: "", amount: "" });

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
  if (terms.landlordRate !== "") {
    const rate = toNumber(terms.landlordRate);
    if (rate === null || rate === 0) errors.landlordRate = "Enter a rate above ₱0.";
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
  overheads: { reason: string; amount: number | null }[];
  total: number;
  dueDate: string;
};

/** kWh used, rounded to 2 decimals so 1648.9 − 1520.4 shows 128.50, not 128.49999. */
export function consumedKwh(reading: ReadingInput): number | null {
  const prev = toNumber(reading.previous);
  const curr = toNumber(reading.current);
  if (prev === null || curr === null || curr < prev) return null;
  return Math.round((curr - prev) * 100) / 100;
}

/** The bill, or null while something required is missing or wrong. */
export function buildPreview(
  data: CycleReadings,
  unit: UnitReading,
  terms: BillTerms,
  reading: ReadingInput,
): BillPreview | null {
  const errors = checkBill(terms, reading, data.reading_date);
  const consumed = consumedKwh(reading);
  const landlordRate = toNumber(terms.landlordRate);
  if (Object.keys(errors).length > 0 || consumed === null || !landlordRate || !isDay(terms.dueDate)) return null;

  return {
    unit,
    startDate: data.start_date,
    // Billed before the cutoff: the period ends on the latest reading's day.
    endDate: data.reading_date,
    provider: data.provider,
    previousKwh: toNumber(reading.previous)!,
    currentKwh: toNumber(reading.current)!,
    consumedKwh: consumed,
    providerRate: toNumber(terms.providerRate),
    landlordRate,
    overheads: filledOverheads(terms.overheads).map((r) => ({ reason: r.reason, amount: toNumber(r.amount) })),
    total: Math.round(consumed * landlordRate * 100) / 100,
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
  `${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kWh`;
