import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatRate } from "../../lib/billingCycles";
import { formatKwh, type BillPreview, type UnitReading } from "../../lib/landlordBilling";
import { FormatDay, FormatPeso } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";

type Props = {
  visible: boolean;
  /** One bill per room, each with its own reading and total. */
  bills: BillPreview[];
  /** Unsent rooms that can't be billed yet (no camera reading). */
  skipped: UnitReading[];
  onCancel: () => void;
  onSend: () => void;
  sending?: boolean;
  error?: string;
};

/** Confirms sending every ready room's bill at once. */
export function SendAllBillsModal({ visible, bills, skipped, onCancel, onSend, sending, error }: Props) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!sending) onCancel();
  };
  const first = bills[0];

  return (
    <Sheet visible={visible} onClose={close} closeLabel="Back to the bill form">
      <View className="shrink rounded-t-[28px] bg-surface" style={{ paddingBottom: insets.bottom + 16 }}>
        <View className="my-3 h-1 w-10 self-center rounded-full bg-line" />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }} showsVerticalScrollIndicator={false}>
          <View className="gap-1 px-1">
            <AppText weight="extrabold" accessibilityRole="header" className="text-xl text-ink">
              Send {bills.length} {bills.length === 1 ? "bill" : "bills"}
            </AppText>
            {first ? (
              <AppText className="text-sm text-muted">
                {formatRate(String(first.landlordRate))} · due {FormatDay(first.dueDate)}. Each tenant gets their own
                bill from their room&apos;s reading.
              </AppText>
            ) : null}
          </View>

          <View className="overflow-hidden rounded-card border border-line bg-white">
            {bills.map((b, i) => (
              <View key={b.unit.unit_id} className={`flex-row items-center gap-3 p-4 ${i > 0 ? "border-t border-line" : ""}`}>
                <View className="flex-1 gap-0.5">
                  <AppText weight="bold" className="text-[15px] text-ink">
                    {b.unit.unit_name} · {b.unit.tenant_name}
                  </AppText>
                  <AppText className="text-xs text-muted">{formatKwh(b.consumedKwh)} used</AppText>
                </View>
                <AppText weight="extrabold" className="text-base text-ink">
                  {FormatPeso(b.total)}
                </AppText>
              </View>
            ))}
          </View>

          {skipped.length > 0 ? (
            <View className="rounded-field bg-peach-soft p-3">
              <AppText className="text-sm leading-5 text-body">
                Not included (no meter reading yet): {skipped.map((u) => u.unit_name).join(", ")}. Open the room to type
                its reading in.
              </AppText>
            </View>
          ) : null}

          {error ? (
            <AppText className="text-sm text-danger" accessibilityRole="alert">
              {error}
            </AppText>
          ) : null}
        </ScrollView>
        <View className="gap-3 px-4 pt-4">
          <Button title={`Send ${bills.length} ${bills.length === 1 ? "bill" : "bills"}`} icon="send" onPress={onSend} loading={sending} />
          <Button title="Back" variant="outline" onPress={onCancel} disabled={sending} />
        </View>
      </View>
    </Sheet>
  );
}
