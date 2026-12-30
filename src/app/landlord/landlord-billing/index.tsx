import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { BillingHeader } from "../../../components/landlord-billing/BillingHeader";
import { CyclePicker } from "../../../components/landlord-billing/CyclePicker";
import { RoomBillsCard } from "../../../components/landlord-billing/RoomBillsCard";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { DateField } from "../../../components/ui/DateField";
import { Screen } from "../../../components/ui/Screen";
import {
  cycleKeys, cycleTitle, getCycles, latestCycle, monthEnd, orderCycleChoices, prepareNextCycle, remainingYearCycles,
  removeCycle, scheduleYear, updateCycle, type BillingCycle, type CycleDates,
} from "../../../lib/billingCycles";
import { pendingRequests } from "../../../lib/joinRequests";
import { dayAfter } from "../../../lib/dates";
import { ManilaToday } from "../../../lib/TenantBills";
import { errorMessage } from "../../../lib/forms";
import { readingKeys } from "../../../lib/landlordBilling";
import { getProperties } from "../../../lib/landlordProperties";

export default function LandlordBilling() {
  const requests = useQuery(pendingRequests);
  const properties = useQuery({ queryKey: ["landlord", "properties"], queryFn: getProperties });
  const [selected, setSelected] = useState<string>();
  const property = properties.data?.find((item) => item.id === selected) ?? properties.data?.[0];

  return (
    <Screen aboveTabs>
      <View className="-mx-1 gap-4">
        <BillingHeader
          hasNotifications={!!requests.data?.length}
          onPressNotifications={() => router.push("/landlord/requests")}
          onPressSettings={property ? () => router.push({
            pathname: "/landlord/property/[id]/edit",
            params: { id: property.id },
          }) : undefined}
        />
        {properties.isPending ? <ActivityIndicator accessibilityLabel="Loading properties" /> : null}
        {properties.isError ? (
          <>
            <AppText className="text-danger">{errorMessage(properties.error)}</AppText>
            <Button title="Retry properties" variant="outline" onPress={() => void properties.refetch()} />
          </>
        ) : null}
        {properties.data?.length === 0 ? <AppText>Add a property from Home to start billing.</AppText> : null}
        {property ? (
          <>
            {properties.data && properties.data.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View className="flex-row gap-2">
                  {properties.data.map((item) => (
                    <Button key={item.id} title={item.name} variant={item.id === property.id ? "primary" : "outline"} onPress={() => setSelected(item.id)} />
                  ))}
                </View>
              </ScrollView>
            ) : null}
            <PropertyBilling key={property.id} propertyId={property.id} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

type CycleAction =
  | { kind: "create"; dates: CycleDates }
  | { kind: "edit"; cycle: BillingCycle; dates: CycleDates }
  | { kind: "remove"; cycle: BillingCycle }
  | { kind: "year"; periods: CycleDates[] };

function PropertyBilling({ propertyId }: { propertyId: string }) {
  const queryClient = useQueryClient();
  const cycles = useQuery({ queryKey: cycleKeys.list(propertyId), queryFn: () => getCycles(propertyId) });
  const [selected, setSelected] = useState<string>();
  const [action, setAction] = useState<CycleAction>();
  const [notice, setNotice] = useState("");
  const today = ManilaToday();
  const latest = latestCycle(cycles.data ?? []);
  const choices = orderCycleChoices(cycles.data ?? [], today);
  const cycle = choices.find((item) => item.id === selected) ?? choices[0];
  const monthStart = `${today.slice(0, 7)}-01`;
  const earliest = latest && latest.end_date >= monthStart ? dayAfter(latest.end_date) : monthStart;
  const yearPlan = remainingYearCycles(latest ? earliest : today, today);
  const save = useMutation({
    mutationFn: async (change: CycleAction) => {
      switch (change.kind) {
        case "create":
          return prepareNextCycle(propertyId, change.dates);
        case "edit":
          return updateCycle(change.cycle.id, change.dates);
        case "remove":
          await removeCycle(change.cycle.id);
          return undefined;
        case "year":
          return scheduleYear(propertyId, change.periods);
      }
    },
    onSuccess: async (_, change) => {
      if (change.kind === "edit") {
        await queryClient.invalidateQueries({ queryKey: readingKeys.cycle(change.cycle.id) });
      }
      if (change.kind === "remove") {
        queryClient.removeQueries({ queryKey: readingKeys.cycle(change.cycle.id) });
      }
      await queryClient.invalidateQueries({ queryKey: cycleKeys.list(propertyId) });
      if (change.kind !== "edit") setSelected(undefined);
      setAction(undefined);
      const messages = {
        create: "Billing cycle scheduled.",
        edit: "Billing cycle updated.",
        remove: "Billing cycle removed.",
        year: "Remaining billing cycles scheduled through December.",
      };
      setNotice(messages[change.kind]);
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: cycleKeys.list(propertyId) }),
  });

  if (cycles.isPending) return <ActivityIndicator accessibilityLabel="Loading billing cycles" />;
  if (cycles.isError) {
    return <Button title="Retry billing cycles" variant="outline" onPress={() => void cycles.refetch()} />;
  }

  function openForm(assignmentId?: string) {
    if (!cycle || cycle.start_date > today) return;
    router.push({
      pathname: "/landlord/landlord-billing/new-bill",
      params: { propertyId, cycleId: cycle.id, ...(assignmentId ? { assignmentId } : { sendAll: "1" }) },
    });
  }

  function begin(change: CycleAction) {
    save.reset();
    setNotice("");
    setAction(change);
  }

  const startNext = !latest ? today : earliest.endsWith("-01") ? earliest : dayAfter(monthEnd(earliest));

  return (
    <View className="gap-3">
      {cycle ? (
        <CyclePicker cycles={choices} selected={cycle} today={today} disabled={!!action} onSelect={setSelected} />
      ) : null}
      {notice ? <AppText accessibilityLiveRegion="polite" className="text-sm text-primary">{notice}</AppText> : null}
      {action ? (
        <View className="gap-3 rounded-card border border-line bg-white p-4">
          <CycleActionFields action={action} earliest={earliest} monthStart={monthStart} disabled={save.isPending}
            onChange={setAction}
          />
          {save.isError ? <AppText accessibilityRole="alert" className="text-danger">{errorMessage(save.error)}</AppText> : null}
          <Button
            title={action.kind === "remove" ? "Confirm removal" : action.kind === "year" ? "Schedule through December" : "Save billing cycle"}
            loading={save.isPending}
            disabled={action.kind === "edit" && action.dates.end_date < monthStart}
            onPress={() => save.mutate(action)}
          />
          <Button title="Cancel" variant="outline" disabled={save.isPending} onPress={() => setAction(undefined)} />
          {action.kind === "create" && (cycle?.can_manage || yearPlan.length > 0) ? (
            <View className="gap-3 border-t border-line pt-3">
              {cycle?.can_manage ? (
                <Button title="Edit selected cycle" icon="edit-2" variant="outline" disabled={save.isPending}
                  onPress={() => begin({ kind: "edit", cycle, dates: { start_date: cycle.start_date, end_date: cycle.end_date } })} />
              ) : null}
              {cycle?.can_manage && cycle.start_date > today ? (
                <Button title="Remove selected cycle" icon="trash-2" variant="outline" disabled={save.isPending}
                  onPress={() => begin({ kind: "remove", cycle })} />
              ) : null}
              {yearPlan.length ? (
                <Button title="Schedule rest of year" icon="calendar" variant="outline" disabled={save.isPending}
                  onPress={() => begin({ kind: "year", periods: yearPlan })} />
              ) : null}
            </View>
          ) : null}
        </View>
      ) : (
        <>
          <Button title={cycle ? "Schedule next cycle" : "Prepare billing cycle"} icon="calendar" variant="outline"
            onPress={() => begin({ kind: "create", dates: { start_date: startNext, end_date: monthEnd(startNext) } })} />
          <Button title="View finalized bills" icon="archive" variant="outline" onPress={() => router.push("/landlord/landlord-billing/finalized")} />
          {cycle ? (
            <RoomBillsCard key={cycle.id} cycle={cycle} upcoming={cycle.start_date > today} onOpenRoom={openForm} onSendAll={() => openForm()} />
          ) : null}
        </>
      )}
    </View>
  );
}

function CycleActionFields({ action, earliest, monthStart, disabled, onChange }: {
  action: CycleAction;
  earliest: string;
  monthStart: string;
  disabled: boolean;
  onChange: (action: CycleAction) => void;
}) {
  if (action.kind === "year") {
    return (
      <>
        <AppText weight="bold">Schedule rest of year</AppText>
        {action.periods.map((period) => <AppText key={period.start_date}>{cycleTitle(period)}</AppText>)}
      </>
    );
  }
  if (action.kind === "remove") {
    return (
      <>
        <AppText weight="bold">Remove billing cycle?</AppText>
        <AppText>{cycleTitle(action.cycle)} will be removed from this property’s schedule.</AppText>
      </>
    );
  }

  const { dates } = action;
  const endMin = dates.start_date < monthStart ? monthStart : dates.start_date;
  return (
    <>
      <AppText weight="bold">{action.kind === "edit" ? "Edit billing cycle" : "Schedule billing cycle"}</AppText>
      <DateField label="First day" min={action.kind === "edit" ? monthStart : earliest}
        value={dates.start_date} disabled={disabled}
        onChange={(day) => onChange({
          ...action,
          dates: {
            start_date: day,
            end_date: dates.end_date >= day && (action.kind === "edit" || day.slice(0, 7) === dates.start_date.slice(0, 7))
              ? dates.end_date : monthEnd(day),
          },
        })}
      />
      <DateField label="Last day" min={endMin} value={dates.end_date} disabled={disabled}
        onChange={(day) => onChange({ ...action, dates: { ...dates, end_date: day } })}
      />
    </>
  );
}
