import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  AddMonths,
  ComputeUsage,
  CurrentBills,
  CurrentPeriod,
  DeriveNotices,
  GetReadings,
  GetUnits,
  GetUnitSummary,
  MonthStart,
} from "./TenantDashboard";
import { CanSubmitProof, GetBillStage, GetPaymentProofs, GetTenantBills, ManilaToday } from "./TenantBills";

/** Re-check the meter every 5 minutes while the app is open. */
const SUMMARY_REFRESH_MS = 5 * 60_000;

/**
 * Everything the tenant's Home, Notifications and Readings screens show. The query
 * keys are shared with the Billing tab, so a payment proof sent there updates Home.
 */
export function useTenantHome() {
  const today = ManilaToday();
  // Six whole months back, plus the day before, so each month has a starting reading.
  const from = AddMonths(MonthStart(today), -6);

  const units = useQuery({ queryKey: ["tenant", "units"], queryFn: GetUnits, refetchInterval: 30_000 });
  const unit = units.data?.[0];

  const summary = useQuery({
    queryKey: ["tenant", "units", unit?.id, "summary"],
    queryFn: () => GetUnitSummary(unit!.id),
    enabled: !!unit,
    refetchInterval: SUMMARY_REFRESH_MS,
  });
  const readings = useQuery({
    queryKey: ["tenant", "units", unit?.id, "readings", from, today],
    queryFn: () => GetReadings(unit!.id, from, today),
    enabled: !!unit,
  });
  const bills = useQuery({ queryKey: ["tenant", "bills"], queryFn: GetTenantBills, enabled: !!unit });

  const latestBill = bills.data ? CurrentBills(bills.data)[0] : undefined;
  // Same key as BillCard and the bill screen: proofs tell "To pay" from "Proof sent".
  const proofs = useQuery({
    queryKey: ["tenant", "bills", latestBill?.id, "proofs"],
    queryFn: () => GetPaymentProofs(latestBill!.id),
    enabled: !!latestBill && CanSubmitProof(latestBill),
  });
  const stage = latestBill
    ? GetBillStage(latestBill, proofs.data?.filter((proof) => proof.review_status === "SUBMITTED").length ?? 0, today)
    : null;

  const period = useMemo(
    () => CurrentPeriod(today, bills.data ?? [], summary.data?.forecast),
    [today, bills.data, summary.data?.forecast],
  );

  const latestKwh = summary.data?.cumulative_kwh != null ? Number(summary.data.cumulative_kwh) : null;
  const usage = useMemo(
    () =>
      readings.data
        ? ComputeUsage(today, period, readings.data.readings, latestKwh, bills.data ?? [])
        : undefined,
    [today, period, readings.data, latestKwh, bills.data],
  );

  const notices = useMemo(
    () => DeriveNotices(today, bills.data ?? [], stage, summary.data),
    [today, bills.data, stage, summary.data],
  );

  return {
    today,
    units,
    unit,
    summary,
    readings,
    bills,
    latestBill,
    stage,
    period,
    usage,
    notices,
    hasUrgent: notices.some((n) => n.urgent),
    refetchAll: () =>
      // refetch() ignores `enabled`, so only refetch what has an id to fetch.
      Promise.all([
        units.refetch(),
        unit ? summary.refetch() : null,
        unit ? readings.refetch() : null,
        unit ? bills.refetch() : null,
        !!latestBill && CanSubmitProof(latestBill) ? proofs.refetch() : null,
      ]),
  };
}
