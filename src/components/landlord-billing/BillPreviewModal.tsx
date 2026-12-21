import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatRate } from "../../lib/billingCycles";
import { formatKwh, type BillPreview } from "../../lib/landlordBilling";
import { FormatDay, FormatPeso } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/IconTile";
import { Sheet } from "../ui/Sheet";

type Props = {
  /** The bill to show; null = closed. */
  bill: BillPreview | null;
  /** Back to the form; everything typed stays. */
  onEdit: () => void;
  onIssue: () => void;
  issuing?: boolean;
  error?: string;
};

/** The whole bill as the tenant will get it, checked before it is sent. */
export function BillPreviewModal({ bill, onEdit, onIssue, issuing, error }: Props) {
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!issuing) onEdit();
  };

  return (
    <Sheet visible={!!bill} onClose={close} closeLabel="Back to the bill form">
      {bill ? (
        <View className="shrink rounded-t-[28px] bg-surface" style={{ paddingBottom: insets.bottom + 16 }}>
          <View className="my-3 h-1 w-10 self-center rounded-full bg-line" />
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 16 }} showsVerticalScrollIndicator={false}>
            <AppText weight="extrabold" accessibilityRole="header" className="px-1 text-xl text-ink">
              Bill preview
            </AppText>
            <Receipt bill={bill} />
            {error ? (
              <AppText className="text-sm text-danger" accessibilityRole="alert">
                {error}
              </AppText>
            ) : null}
          </ScrollView>
          <View className="gap-3 px-4 pt-4">
            <Button title="Issue Bill / Send Receipt" icon="send" onPress={onIssue} loading={issuing} />
            <Button title="Edit Bill" icon="edit-3" variant="outline" onPress={onEdit} disabled={issuing} />
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

/** The receipt-style card. */
function Receipt({ bill }: { bill: BillPreview }) {
  return (
    <View className="overflow-hidden rounded-card border border-line bg-white">
      {/* Header */}
      <View className="flex-row items-center gap-3 bg-primary-dark px-4 py-4">
        <IconTile icon="zap" tone="energy" size="sm" round />
        <View className="flex-1">
          <AppText weight="extrabold" className="text-base text-white">
            EleConSulit
          </AppText>
          <AppText className="text-xs text-glow">Property Billing Statement</AppText>
        </View>
      </View>

      <View className="gap-4 p-4">
        <Section>
          <Row label="Unit" value={bill.unit.unit_name} />
          <Row label="Tenant" value={bill.unit.tenant_name} />
          <Row label="Contact number" value={bill.unit.tenant_contact ?? "Not provided"} />
          <Row label="Billing period" value={`${FormatDay(bill.startDate)} – ${FormatDay(bill.endDate)}`} />
        </Section>

        <Section title="Meter readings">
          <Row label="Previous reading" value={formatKwh(bill.previousKwh)} />
          <Row label="Current reading" value={formatKwh(bill.currentKwh)} />
          <Row label="Total consumed" value={formatKwh(bill.consumedKwh)} strong />
        </Section>

        <Section title="Rates">
          <Row
            label={`${bill.provider} rate`}
            value={bill.providerRate === null ? "Not set" : formatRate(String(bill.providerRate))}
          />
          <Row label="Applied rate" value={formatRate(String(bill.landlordRate))} strong />
        </Section>

        {bill.overheads.length > 0 ? (
          <Section title="Why the rate is higher">
            {bill.overheads.map((o, i) => (
              <Row
                key={i}
                label={`• ${o.reason}`}
                value={o.amount === null ? "" : `+${formatRate(String(o.amount))}`}
              />
            ))}
          </Section>
        ) : null}

        {/* Total */}
        <View className="gap-1 rounded-field bg-primary-tint p-4">
          <AppText weight="bold" className="text-xs uppercase tracking-[1.5px] text-primary-dark">
            Total electricity bill
          </AppText>
          <AppText weight="extrabold" className="text-[30px] leading-9 text-ink" accessibilityLabel={`Total ${FormatPeso(bill.total)}`}>
            {FormatPeso(bill.total)}
          </AppText>
          <AppText className="text-xs text-body">
            {formatKwh(bill.consumedKwh)} × {formatRate(String(bill.landlordRate))}
          </AppText>
        </View>

        {/* Due date */}
        <View className="flex-row items-center gap-3 rounded-field bg-peach-soft p-4">
          <IconTile icon="calendar" tone="warm" size="sm" round />
          <View className="flex-1">
            <AppText className="text-xs text-body">Please pay on or before</AppText>
            <AppText weight="extrabold" className="text-lg text-ink">
              {FormatDay(bill.dueDate)}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View className="gap-2 border-b border-dashed border-line pb-4">
      {title ? (
        <AppText weight="bold" className="text-xs uppercase tracking-[1.5px] text-primary">
          {title}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View className="flex-row justify-between gap-4">
      <AppText weight={strong ? "bold" : "regular"} className="flex-1 text-sm text-muted">
        {label}
      </AppText>
      <AppText weight={strong ? "extrabold" : "semibold"} className="text-right text-sm text-ink">
        {value}
      </AppText>
    </View>
  );
}
