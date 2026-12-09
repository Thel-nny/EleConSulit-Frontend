/** Philippine mobile numbers. Same rule as the backend (accounts.normalize_mobile). */

const PH_MOBILE = /^(?:\+?63|0)?(9\d{9})$/;

export const MOBILE_HINT = "Enter a Philippine mobile number, like 0917 123 4567.";

/** "0917 123 4567", "+63 917-123-4567", … -> "+639171234567", or null if it isn't one. */
export function normalizeMobile(typed: string): string | null {
  const match = PH_MOBILE.exec(typed.replace(/[\s\-().]/g, ""));
  return match ? `+63${match[1]}` : null;
}

/** "+639171234567" -> "0917 123 4567", the way people read it. */
export function formatMobile(mobile: string): string {
  const local = `0${mobile.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}
