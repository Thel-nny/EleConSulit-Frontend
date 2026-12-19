/**
 * Data for the landlord home dashboard.
 *
 * Properties are REAL: GET /v1/properties (lib/landlordProperties.ts).
 * Still MOCK:
 *  - usage.kwh         = no endpoint yet; needs a billing-period kWh total per landlord
 *  - hasNotifications  = GET /v1/join-requests (pending) has at least one item
 */

export type BillingPeriod = { start: Date; end: Date };

export type LandlordDashboard = {
  usage: { kwh: number; period: BillingPeriod };
  hasNotifications: boolean;
};

export const mockDashboard: LandlordDashboard = {
  usage: {
    kwh: 318.7,
    period: { start: new Date(2026, 5, 1), end: new Date(2026, 5, 30) },
  },
  hasNotifications: true,
};

export function greetingFor(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** "Jun 1 – 30" (short) or "June 1–30" (long). Spans two months: "Jun 28 – Jul 27". */
export function formatPeriod({ start, end }: BillingPeriod, style: "short" | "long" = "short") {
  const month = (d: Date) => d.toLocaleString("en-US", { month: style });
  const dash = style === "short" ? " – " : "–";
  if (start.getMonth() === end.getMonth()) {
    return `${month(start)} ${start.getDate()}${dash}${end.getDate()}`;
  }
  return `${month(start)} ${start.getDate()}${dash}${month(end)} ${end.getDate()}`;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
