import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, Pressable, View } from "react-native";
import { cycleTitle, type BillingCycle } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import {
  formatKwh,
  getCycleReadings,
  ocrConsumed,
  readingKeys,
  roomBillStage,
  type RoomBillStage,
  type UnitReading,
} from "../../lib/landlordBilling";
import { useState } from "react";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { RoomBillSheet } from "./RoomBillSheet";

type Props = {
  cycle: BillingCycle;
  /** Open one room's bill. */
  onOpenRoom: (unitId: string) => void;
  /** Open the bill form ready to send every room's bill. */
  onSendAll: () => void;
};

const STAGE: Record<RoomBillStage, { label: string; box: string; text: string }> = {
  SENT: { label: "Sent", box: "bg-primary-tint", text: "text-primary-dark" },
  READY: { label: "Ready", box: "bg-accent-soft", text: "text-primary" },
  NEEDS_READING: { label: "Needs reading", box: "bg-peach-soft", text: "text-danger" },
};

/** Every room's bill for a cycle, from its ESP32-CAM reading, with a button to send them. */
export function RoomBillsCard({ cycle, onOpenRoom, onSendAll }: Props) {
  const readings = useQuery({ queryKey: readingKeys.cycle(cycle.id), queryFn: () => getCycleReadings(cycle) });
  const [tapped, setTapped] = useState<string | null>(null);
  const units = readings.data?.units ?? [];
  const unsent = units.filter((u) => u.bill_status !== "SENT").length;
  const sentCount = units.length - unsent;

  return (
    <View className="gap-3 rounded-card border border-line bg-white p-4">
      <View className="gap-0.5">
        <AppText weight="extrabold" accessibilityRole="header" className="text-lg text-ink">
          Room bills
        </AppText>
        <AppText className="text-[13px] text-muted">
          {cycleTitle(cycle)} · readings from each room&apos;s meter camera
        </AppText>
      </View>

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
          <View className="overflow-hidden rounded-field border border-line">
            {units.map((u, i) => (
              <RoomRow key={u.unit_id} unit={u} first={i === 0} onPress={() => setTapped(u.unit_id)} />
            ))}
          </View>

          <AppText className="text-xs text-faint">
            {sentCount} of {units.length} bills sent. Tap a room to prepare its bill, even before the cutoff.
          </AppText>

          {readings.data ? (
            <RoomBillSheet
              unit={units.find((u) => u.unit_id === tapped) ?? null}
              data={readings.data}
              onClose={() => setTapped(null)}
              onPrepare={(unitId) => {
                setTapped(null);
                onOpenRoom(unitId);
              }}
            />
          ) : null}

          {unsent > 0 ? (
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

function RoomRow({ unit, first, onPress }: { unit: UnitReading; first: boolean; onPress: () => void }) {
  const stage = roomBillStage(unit);
  const s = STAGE[stage];
  const used = ocrConsumed(unit);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${unit.unit_name}, ${unit.tenant_name}, ${s.label}. Billing options`}
      className={`flex-row items-center gap-3 bg-white px-3 py-3 active:bg-surface ${first ? "" : "border-t border-line"}`}
    >
      <View className="flex-1 gap-0.5">
        <AppText weight="bold" className="text-[15px] text-ink">
          {unit.unit_name}
        </AppText>
        <AppText className="text-xs text-muted" numberOfLines={1}>
          {unit.tenant_name} · {used === null ? "No reading" : formatKwh(used)}
        </AppText>
      </View>
      <View className={`rounded-full px-2.5 py-1 ${s.box}`}>
        <AppText weight="bold" className={`text-[11px] ${s.text}`}>
          {s.label}
        </AppText>
      </View>
      <Feather name="chevron-right" size={18} color={colors.faint} />
    </Pressable>
  );
}
