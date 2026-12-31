import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { Sheet } from "../../../components/ui/Sheet";
import { cycleTitle } from "../../../lib/billingCycles";
import { colors } from "../../../lib/colors";
import { fonts } from "../../../lib/fonts";
import { FormatPeso, GetTenantBills, type Bill } from "../../../lib/TenantBills";

const periodKey = (bill: Bill) => `${bill.period_start}/${bill.period_end}`;
const normalizeRoom = (text: string) => text.toLowerCase().replace(/\s+/g, "");

export default function LandlordBills() {
  const bills = useQuery({ queryKey: ["landlord", "bills"], queryFn: GetTenantBills });
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("");
  const [showPeriods, setShowPeriods] = useState(false);
  const insets = useSafeAreaInsets();
  const { finalized, periods } = useMemo(() => {
    const finalized = (bills.data ?? []).filter((bill) => bill.status !== "DRAFT" && bill.status !== "PENDING_READING" && bill.status !== "SUPERSEDED");
    const labels = new Map<string, string>();
    for (const bill of finalized) {
      const key = periodKey(bill);
      if (!labels.has(key)) {
        labels.set(key, cycleTitle({ start_date: bill.period_start, end_date: bill.period_end }));
      }
    }
    const periods = new Map([["", "All billing periods"]]);
    for (const key of [...labels.keys()].sort().reverse()) periods.set(key, labels.get(key)!);
    return { finalized, periods };
  }, [bills.data]);
  const active = periods.has(period) ? period : "";
  const query = normalizeRoom(search);
  const visible = finalized.filter((bill) =>
    (!active || periodKey(bill) === active) && normalizeRoom(bill.unit_name).includes(query)
  );

  return (
    <Screen aboveTabs back hero={{ eyebrow: "Landlord", title: "Finalized bills", subtitle: "Download or share the exact saved version." }}>
      <View className="gap-3">
        {bills.isPending ? <ActivityIndicator color={colors.primary.DEFAULT} /> : null}
        {bills.isError ? (
          <View className="gap-3 rounded-card border border-line bg-white p-4">
            <AppText className="text-sm text-danger">Bills could not be loaded.</AppText>
            <Button title="Try again" variant="outline" icon="refresh-cw" onPress={() => void bills.refetch()} />
          </View>
        ) : null}
        {bills.isSuccess && !finalized.length ? (
          <View className="rounded-card border border-line bg-white p-5">
            <AppText weight="bold" className="text-base text-ink">No finalized bills yet</AppText>
            <AppText className="mt-1 text-sm text-muted">Bills appear here after they are sent to a tenant.</AppText>
          </View>
        ) : null}
        {finalized.length > 0 ? (
          <>
            <View className="min-h-14 flex-row items-center gap-3 rounded-field border border-line bg-white px-4">
              <Feather name="search" size={19} color={colors.primary.DEFAULT} />
              <TextInput
                accessibilityLabel="Search by room name or number"
                placeholder="Search by room name or number"
                placeholderTextColor={colors.muted}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                returnKeyType="search"
                className="flex-1 py-3 text-[15px] text-ink"
                style={{ fontFamily: fonts.medium }}
              />
              {search ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Clear room search" hitSlop={12} onPress={() => setSearch("")}>
                  <Feather name="x-circle" size={19} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Billing period, ${periods.get(active)}`}
              accessibilityState={{ expanded: showPeriods }}
              onPress={() => { Keyboard.dismiss(); setShowPeriods(true); }}
              className="min-h-14 flex-row items-center gap-3 rounded-field border border-line bg-white px-4 py-3 active:bg-accent-soft"
            >
              <Feather name="calendar" size={19} color={colors.primary.DEFAULT} />
              <AppText weight="bold" className="flex-1 text-[15px] text-primary">{periods.get(active)}</AppText>
              <Feather name="chevron-down" size={18} color={colors.primary.DEFAULT} />
            </Pressable>
            <Sheet visible={showPeriods} onClose={() => setShowPeriods(false)} closeLabel="Close billing periods">
              <View className="shrink rounded-t-[28px] bg-white px-5 pt-5" style={{ paddingBottom: insets.bottom + 16 }}>
                <View className="mb-3 flex-row items-center justify-between">
                  <AppText accessibilityRole="header" weight="extrabold" className="text-xl text-ink">Billing period</AppText>
                  <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} onPress={() => setShowPeriods(false)}>
                    <Feather name="x" size={22} color={colors.muted} />
                  </Pressable>
                </View>
                <ScrollView>
                  {[...periods].map(([key, label]) => (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active === key }}
                      onPress={() => { setPeriod(key); setShowPeriods(false); }}
                      className={`min-h-14 flex-row items-center gap-2 rounded-field px-4 py-3 ${active === key ? "bg-accent-soft" : "active:bg-surface"}`}
                    >
                      <AppText weight="bold" className="flex-1 text-[15px] text-ink">{label}</AppText>
                      {active === key ? <Feather name="check" size={19} color={colors.primary.DEFAULT} /> : null}
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </Sheet>
            <View className="mt-1 flex-row items-center justify-between">
              <AppText accessibilityLiveRegion="polite" weight="bold" className="text-sm text-muted">
                {visible.length} {visible.length === 1 ? "bill" : "bills"}
              </AppText>
              {active || query ? (
                <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { setPeriod(""); setSearch(""); }}>
                  <AppText weight="bold" className="text-sm text-primary">Clear filters</AppText>
                </Pressable>
              ) : null}
            </View>
            {!visible.length ? (
              <View className="gap-1 rounded-card border border-line bg-white p-5">
                <AppText weight="bold" className="text-base text-ink">No matching bills</AppText>
                <AppText className="text-sm text-muted">Try another room or billing period.</AppText>
              </View>
            ) : null}
          </>
        ) : null}
        {visible.map((bill) => (
          <Pressable
            key={bill.id}
            accessibilityRole="button"
            onPress={() => router.push(`/landlord/landlord-billing/${bill.id}`)}
            className="flex-row items-center gap-3 rounded-card border border-line bg-white p-4 active:bg-surface"
          >
            <View className="flex-1 gap-1">
              <AppText weight="extrabold" className="text-base text-ink">{bill.unit_name}</AppText>
              <AppText className="text-sm text-muted">{periods.get(periodKey(bill))}</AppText>
              <AppText className="text-xs text-muted">Version {bill.version} · {bill.is_latest_version ? bill.status : "Replaced"}</AppText>
              <AppText weight="bold" className="text-primary">{FormatPeso(bill.total_amount)}</AppText>
            </View>
            <Feather name="chevron-right" size={20} color={colors.faint} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
