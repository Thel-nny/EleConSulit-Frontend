import { ManilaToday } from "../../lib/TenantBills";
import { CutoffActions } from "./CutoffActions";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import Animated, { Easing, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { fonts } from "../../lib/fonts";
import { shortDay, type BillingCycle } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import {
  finalizedBillId,
  formatKwh,
  getCycleReadings,
  ocrConsumed,
  readingKeys,
  roomBillStage,
  type RoomBillStage,
  type UnitReading,
} from "../../lib/landlordBilling";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { RoomBillSheet } from "./RoomBillSheet";

type Props = {
  cycle: BillingCycle;
  upcoming: boolean;
  /** Open one room's bill. */
  onOpenRoom: (assignmentId: string) => void;
  /** Open the bill form ready to send every room's bill. */
  onSendAll: () => void;
};

const STAGE: Record<RoomBillStage | "UPCOMING", { label: string; box: string; text: string }> = {
  UPCOMING: { label: "Not started", box: "bg-accent-soft", text: "text-muted" },
  SENT: { label: "Sent", box: "bg-primary", text: "text-white" },
  READY: { label: "Ready", box: "bg-primary-tint", text: "text-primary-dark" },
  NEEDS_READING: { label: "Needs reading", box: "bg-peach-soft", text: "text-danger" },
};

/** Every room's bill for a cycle, from its ESP32-CAM reading, with a button to send them. */
export function RoomBillsCard({ cycle, upcoming, onOpenRoom, onSendAll }: Props) {
  const readings = useQuery({ queryKey: readingKeys.cycle(cycle.id), queryFn: () => getCycleReadings(cycle) });
  const [tapped, setTapped] = useState<string | null>(null);
  const [search, setSearch] = useState<string | null>(null);
  const query = search?.trim().toLowerCase();
  const units = readings.data?.units ?? [];
  const visible = query
    ? units.filter((unit) => [unit.unit_name, unit.tenant_name].some((name) => name.toLowerCase().includes(query)))
    : units;
  const unsent = units.filter((u) => u.bill_status !== "SENT").length;
  const afterCutoff = cycle.end_date < ManilaToday() && cycle.status !== "BILLED";
  const blocked = afterCutoff && (cycle.status === "OPEN" || cycle.rate_source !== "main_bill");
  const sentCount = units.length - unsent;
  const summary = upcoming
    ? `Billing opens ${shortDay(cycle.start_date)}`
    : units.length ? `${sentCount} of ${units.length} bills sent` : "Meter readings and bill status";

  return (
    <View className="mt-1 gap-3.5">
      {afterCutoff ? (
        <CutoffActions key={cycle.status + cycle.rate_source} cycle={cycle}
          pending={units.some(u => u.bill_status === "PENDING_READING")} />
      ) : null}
      <RoomSearch
        summary={summary}
        enabled={units.length > 0}
        search={search}
        onChange={setSearch}
      />

      {readings.isPending ? (
        <ActivityIndicator color={colors.primary.DEFAULT} />
      ) : readings.isError ? (
        <View className="gap-3">
          <AppText className="text-sm text-danger">{errorMessage(readings.error)}</AppText>
          <Button title="Try again" variant="outline" icon="refresh-cw" onPress={() => void readings.refetch()} />
        </View>
      ) : units.length === 0 ? (
        <AppText className="text-sm text-muted">No rooms with a tenant and a meter camera yet.</AppText>
      ) : (
        <>
          {visible.map((unit) => (
            <RoomRow key={unit.assignment_id} unit={unit} onPress={upcoming || (blocked && !finalizedBillId(unit)) ? undefined : () => setTapped(unit.assignment_id)} />
          ))}
          {!visible.length ? (
            <AppText className="py-3 text-center text-sm text-muted">No matching rooms or tenants.</AppText>
          ) : null}

          {!upcoming && readings.data ? (
            <RoomBillSheet
              unit={units.find((u) => u.assignment_id === tapped) ?? null}
              data={readings.data}
              onClose={() => setTapped(null)}
              onPrepare={(assignmentId) => {
                setTapped(null);
                const unit = units.find((u) => u.assignment_id === assignmentId);
                if (!unit) return;
                const billId = finalizedBillId(unit);
                if (billId) router.push(`/landlord/landlord-billing/${billId}`);
                else onOpenRoom(assignmentId);
              }}
            />
          ) : null}

          {upcoming || blocked || query ? null : unsent > 0 ? (
            <Button title={`Send all bills (${unsent})`} icon="send" onPress={onSendAll} />
          ) : (
            <View className="flex-row items-center justify-center gap-2 py-2">
              <Feather name="check-circle" size={16} color={colors.primary.DEFAULT} />
              <AppText weight="bold" className="text-sm text-primary">
                All bills sent
              </AppText>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const SEARCH_SIZE = 46;

function RoomSearch({ summary, enabled, search, onChange }: {
  summary: string;
  enabled: boolean;
  search: string | null;
  onChange: (value: string | null) => void;
}) {
  const open = search !== null;
  const width = useSharedValue(SEARCH_SIZE);
  const progress = useSharedValue(0);
  const barStyle = useAnimatedStyle(() => ({
    width: SEARCH_SIZE + (width.value - SEARCH_SIZE) * progress.value,
    borderRadius: 18 - 4 * progress.value,
    backgroundColor: interpolateColor(progress.value, [0, 1], [colors.primary.dark, colors.white]),
  }));
  const titleStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - progress.value * 3) }));
  const fieldStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, progress.value * 2 - 1) }));
  const lightIconStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));

  function toggle() {
    progress.set(withTiming(open ? 0 : 1, { duration: 250, easing: Easing.out(Easing.cubic) }));
    onChange(open ? null : "");
  }

  return (
    <View
      className="justify-center"
      style={{ minHeight: SEARCH_SIZE }}
      onLayout={(event) => width.set(event.nativeEvent.layout.width)}
    >
      <Animated.View
        style={titleStyle}
        className="gap-0.5 pr-16"
        accessibilityElementsHidden={open}
        importantForAccessibility={open ? "no-hide-descendants" : "auto"}
      >
        <AppText weight="extrabold" accessibilityRole="header" className="text-lg text-ink">All rooms</AppText>
        <AppText className="text-xs text-muted">{summary}</AppText>
      </Animated.View>
      {enabled || open ? (
        <Animated.View
          className="absolute right-0 flex-row items-center"
          style={[{
            height: SEARCH_SIZE,
            shadowColor: colors.primary.dark,
            shadowOpacity: 0.1,
            shadowOffset: { width: 0, height: 3 },
            shadowRadius: 7,
            elevation: 3,
          }, barStyle]}
        >
          <View className="flex-1 flex-row items-center overflow-hidden rounded-field">
            <View style={{ width: SEARCH_SIZE, height: SEARCH_SIZE }} className="items-center justify-center" accessible={false}>
              <Feather name="search" size={20} color={colors.primary.dark} />
              <Animated.View style={lightIconStyle} className="absolute">
                <Feather name="search" size={20} color={colors.white} />
              </Animated.View>
            </View>
            {open ? (
              <Animated.View style={fieldStyle} className="flex-1 flex-row items-center">
                <TextInput
                  autoFocus
                  autoCorrect={false}
                  returnKeyType="search"
                  accessibilityLabel="Search by room or tenant"
                  placeholder="Room or tenant"
                  placeholderTextColor={colors.muted}
                  value={search}
                  onChangeText={onChange}
                  className="h-11 flex-1 p-0 text-base text-ink"
                  style={{ fontFamily: fonts.medium }}
                />
                <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel="Close search"
                  className="h-11 w-11 items-center justify-center active:opacity-60">
                  <Feather name="x" size={20} color={colors.primary.dark} />
                </Pressable>
              </Animated.View>
            ) : (
              <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel="Search rooms"
                className="absolute inset-0" />
            )}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function RoomRow({ unit, onPress }: { unit: UnitReading; onPress?: () => void }) {
  const locked = !onPress;
  const stage = locked ? "UPCOMING" : roomBillStage(unit);
  const s = STAGE[stage];
  const used = locked ? null : ocrConsumed(unit);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      disabled={locked}
      accessibilityState={{ disabled: locked }}
      accessibilityHint={locked ? undefined : "Open room billing options"}
      className="gap-3 rounded-card border border-line bg-white p-4 active:bg-surface"
      style={{ shadowColor: colors.primary.dark, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 }}
    >
      <View className="flex-row items-center gap-3">
        <View className={`h-11 w-11 items-center justify-center rounded-field ${locked || stage === "SENT" ? "bg-tile" : "bg-primary"}`}>
          <Feather name="file-text" size={18} color={locked || stage === "SENT" ? colors.primary.DEFAULT : colors.white} />
        </View>
        <View className="flex-1 gap-0.5">
          <AppText weight="extrabold" className="text-base text-ink">{unit.unit_name}</AppText>
          <AppText className="text-xs text-muted" numberOfLines={2}>{unit.tenant_name}</AppText>
        </View>
        <Feather name={locked ? "lock" : "chevron-right"} size={18} color={colors.muted} />
      </View>
      <View className="flex-row gap-3 border-t border-accent-soft pt-3">
        <View className="flex-1 gap-1">
          <AppText weight="semibold" className="text-[10px] uppercase tracking-[1.3px] text-muted">Meter usage</AppText>
          <AppText weight="bold" className="text-sm text-ink">{locked ? "\u2014" : used === null ? "Unavailable" : formatKwh(used)}</AppText>
        </View>
        <View className="flex-1 items-start gap-1">
          <AppText weight="semibold" className="text-[10px] uppercase tracking-[1.3px] text-muted">Bill status</AppText>
          <View className={`rounded-full px-3 py-1 ${s.box}`}>
            <AppText weight="bold" className={`text-xs ${s.text}`}>{s.label}</AppText>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
