/**
 * Date helpers for date inputs. Values stay "YYYY-MM-DD" (what the backend uses);
 * people see and pick them as "MM-DD-YYYY".
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** 2026, 11 (December, 0-based), 30 → "2026-12-30" */
export const isoDay = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;

/** "2026-12-30" → "12-30-2026"; "" stays "". */
export function toMDY(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${m}-${d}-${y}` : "";
}

/** "2026-12-30" → { year: 2026, month: 11, day: 30 }, or null if not a date. */
export function splitDay(iso: string): { year: number; month: number; day: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, m, day] = iso.split("-").map(Number);
  return { year, month: m - 1, day };
}

/** "2026-12-31" → "2027-01-01" */
export function dayAfter(iso: string): string {
  const p = splitDay(iso);
  if (!p) return iso;
  const d = new Date(p.year, p.month, p.day + 1);
  return isoDay(d.getFullYear(), d.getMonth(), d.getDate());
}

export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/** 0 = Sunday … 6 = Saturday, for the 1st of the month. */
export const firstWeekday = (year: number, month: number) => new Date(year, month, 1).getDay();

/** "December 2026" */
export const monthTitle = (year: number, month: number) =>
  new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
