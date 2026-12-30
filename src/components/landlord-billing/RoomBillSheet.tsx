import { Feather } from "@expo/vector-icons";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { shortDay } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import {
  formatCapture,
  formatKwh,
  isEarly,
  ocrConsumed,
  roomBillStage,
  type CycleReadings,
  type UnitReading,
} from "../../lib/landlordBilling";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/IconTile";
import { Sheet } from "../ui/Sheet";

type Props = {
  /** The room tapped; null = closed. */
  unit: UnitReading | null;
  data: CycleReadings;
  onClose: () => void;
  /** Open the bill form for this room. */
  onPrepare: (assignmentId: string) => void;
};

/** A room's options on the Billing tab: prepare its bill, even before the cutoff. */
export function RoomBillSheet({ unit, data, onClose, onPrepare }: Props) {
  const insets = useSafeAreaInsets();
  const early = isEarly(data);

  return (
    <Sheet visible={!!unit} onClose={onClose}>
      {unit ? (
        <Body unit={unit} data={data} early={early} onPrepare={onPrepare} onClose={onClose} bottom={insets.bottom} />
      ) : null}
    </Sheet>
  );
}

function Body({
  unit,
  data,
  early,
  onPrepare,
  onClose,
  bottom,
}: {
  unit: UnitReading;
  data: CycleReadings;
  early: boolean;
  onPrepare: (assignmentId: string) => void;
  onClose: () => void;
  bottom: number;
}) {
  const stage = roomBillStage(unit);
  const used = ocrConsumed(unit);

  return (
    <View className="gap-4 rounded-t-[28px] bg-white px-5 pt-3" style={{ paddingBottom: bottom + 16 }}>
      <View className="h-1 w-10 self-center rounded-full bg-line" />

      <View className="flex-row items-center gap-3">
        <IconTile icon="home" round />
        <View className="flex-1">
          <AppText weight="extrabold" className="text-lg text-ink">
            {unit.unit_name}
          </AppText>
          <AppText className="text-sm text-muted">
            {unit.tenant_name} · {unit.tenant_contact ?? "No mobile number"}
          </AppText>
        </View>
      </View>

      <View className="gap-2 rounded-field bg-surface p-4">
        <View className="flex-row justify-between">
          <AppText className="text-sm text-muted">{early ? "Used so far" : "Used this cycle"}</AppText>
          <AppText weight="bold" className="text-sm text-ink">
            {used === null ? "No reading" : formatKwh(used)}
          </AppText>
        </View>
        <View className="flex-row items-center gap-2">
          <Feather name="camera" size={13} color={colors.faint} />
          <AppText className="flex-1 text-xs text-faint">
            {unit.captured_at ? `Meter camera read it on ${formatCapture(unit.captured_at)}` : unit.reading_error ?? "No camera reading yet"}
          </AppText>
        </View>
      </View>

      {stage === "SENT" ? (
        <View className="flex-row items-center gap-2">
          <Feather name="check-circle" size={16} color={colors.primary.DEFAULT} />
          <AppText weight="bold" className="text-sm text-primary">
            This room&apos;s bill has been sent.
          </AppText>
        </View>
      ) : early ? (
        <View className="flex-row gap-3 rounded-field bg-accent-soft p-3">
          <Feather name="clock" size={18} color={colors.primary.DEFAULT} />
          <AppText className="flex-1 text-sm leading-5 text-body">
            The cutoff is {shortDay(data.end_date)}, but you can prepare this bill now. It will cover{" "}
            {shortDay(unit.period_start ?? data.start_date)} to {shortDay(unit.period_end ?? data.reading_date)}.
          </AppText>
        </View>
      ) : null}

      {stage === "SENT" ? (
        <Button title="View bill" icon="file-text" variant="outline" onPress={() => onPrepare(unit.assignment_id)} />
      ) : (
        <Button
          title={early ? "Prepare billing now" : "Prepare billing"}
          icon="file-plus"
          onPress={() => onPrepare(unit.assignment_id)}
        />
      )}
      <Button title="Cancel" variant="outline" onPress={onClose} />
    </View>
  );
}
