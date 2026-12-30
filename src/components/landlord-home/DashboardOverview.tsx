import { useQueries } from "@tanstack/react-query";
import { router } from "expo-router";
import { cycleKeys, getCycles } from "../../lib/billingCycles";
import { getCycleReadings, ocrConsumed, readingKeys } from "../../lib/landlordBilling";
import { formatPeriod } from "../../lib/landlordDashboard";
import type { PropertySummary } from "../../lib/landlordProperties";
import { ManilaToday } from "../../lib/TenantBills";
import { BillingCycleBanner } from "./BillingCycleBanner";
import { PropertyOverviewCard } from "./PropertyOverviewCard";

export function DashboardOverview({ properties }: { properties: PropertySummary[] }) {
  const today = ManilaToday();
  const roomCount = properties.reduce((sum, property) => sum + property.room_count, 0);
  const schedules = useQueries({
    queries: properties.map(({ id }) => ({
      queryKey: cycleKeys.list(id),
      queryFn: () => getCycles(id),
    })),
  });
  const cycles = schedules.flatMap(({ data }) =>
    data?.filter(cycle => cycle.start_date <= today && today <= cycle.end_date) ?? []
  );
  const readings = useQueries({
    queries: cycles.map(cycle => ({
      queryKey: readingKeys.cycle(cycle.id),
      queryFn: () => getCycleReadings(cycle),
    })),
  });

  const first = cycles[0];
  const samePeriod = first && cycles.every(c => c.start_date === first.start_date && c.end_date === first.end_date);
  const period = samePeriod ? {
    start: new Date(first.start_date + "T00:00:00"),
    end: new Date(first.end_date + "T00:00:00"),
  } : null;
  const usage = readings.flatMap(({ data }) => data?.units ?? [])
    .map(unit => ({ room: unit.unit_id, kwh: ocrConsumed(unit) }));
  const values = usage.map(item => item.kwh).filter(value => value !== null);
  const measured = new Set(usage.filter(item => item.kwh !== null).map(item => item.room)).size;
  const pending = [...schedules, ...readings].some(query => query.isPending);
  const failed = [...schedules, ...readings].some(query => query.isError);
  const usageLabel = failed ? "Readings unavailable"
    : pending ? "Loading readings…"
    : !values.length ? "No readings yet"
    : measured === roomCount && values.length === usage.length ? "Total used · all rooms"
    : `Partial · ${measured} of ${roomCount} rooms`;
  const dates = period ? formatPeriod(period, "long") : first ? "Multiple periods" : "No current cycle";
  const status = failed ? "Readings unavailable"
    : pending ? "Loading readings…"
    : !first ? dates
    : dates + " · " + (cycles.every(c => c.status === "BILLED") ? "billed" : "readings ongoing");

  return (
    <>
      <PropertyOverviewCard
        propertyCount={properties.length}
        roomCount={roomCount}
        kwh={pending || failed || !values.length ? null : values.reduce((sum, value) => sum + value, 0)}
        usageLabel={usageLabel}
        periodLabel={pending || failed ? "" : period ? formatPeriod(period) : dates}
      />
      <BillingCycleBanner status={status} onPress={() => router.replace("/landlord/landlord-billing")} />
    </>
  );
}
