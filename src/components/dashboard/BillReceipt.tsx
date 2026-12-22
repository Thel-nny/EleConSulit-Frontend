import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { colors } from "../../lib/colors";
import { FormatBillMonth, FormatDay, FormatPeso, type Bill, type BillStage } from "../../lib/TenantBills";
import { FormatKwh, ShortDay } from "../../lib/TenantDashboard";
import { BillStatusBadge } from "../bills/BillStatusBadge";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";

const TOOTH = 16; // width of one torn-paper tooth
const TOOTH_H = 8;

/** The newest bill as a paper receipt with torn edges, and what to do next under it. */
export function BillReceipt({ bill, stage, onOpen }: { bill: Bill; stage: BillStage; onOpen: () => void }) {
  const [width, setWidth] = useState(0);
  const charge = Number(bill.electricity_charge);
  const other = Number(bill.total_amount) - charge;

  return (
    <View className="gap-3">
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ shadowColor: colors.primary.dark, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } }}
        accessible
        accessibilityLabel={`${FormatBillMonth(bill)} bill, ${FormatPeso(bill.total_amount)}, ${DueLine(bill, stage)}`}
      >
        <TornEdge width={width} edge="top" />
        <View className="gap-3 bg-white px-[22px] py-3">
          <View className="items-center gap-1">
            <AppText weight="extrabold" className="text-xl tracking-[3px] text-ink">
              ELECTRIC BILL
            </AppText>
            <AppText className="text-xs text-muted">{bill.unit_name}</AppText>
            <AppText className="text-xs text-muted">
              {ShortDay(bill.period_start)} – {FormatDay(bill.period_end)}
            </AppText>
          </View>
          <DashedRule />
          <Row label="Previous reading" value={`${FormatKwh(Number(bill.previous_reading_kwh))} kWh`} />
          <Row label="Current reading" value={`${FormatKwh(Number(bill.current_reading_kwh))} kWh`} />
          <Row label="Used" value={`${FormatKwh(Number(bill.total_kwh))} kWh`} />
          <Row label="Rate" value={`${FormatPeso(bill.rate_per_kwh)} / kWh`} />
          <Row label="Electricity charge" value={FormatPeso(charge)} />
          {other > 0.004 ? <Row label="Other charges" value={FormatPeso(other)} /> : null}
          <DashedRule />
          <View className="flex-row items-baseline justify-between">
            <AppText weight="extrabold" className="text-[13px] tracking-[2px] text-ink">
              TOTAL
            </AppText>
            <AppText weight="extrabold" className="text-[32px] leading-[38px] text-ink">
              {FormatPeso(bill.total_amount)}
            </AppText>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <AppText
              weight="semibold"
              className={`flex-1 text-[13px] ${stage === "OVERDUE" ? "text-danger" : stage === "PAID" ? "text-primary" : "text-muted"}`}
            >
              {DueLine(bill, stage)}
            </AppText>
            <BillStatusBadge stage={stage} />
          </View>
          {stage === "OVERDUE" ? (
            <View className="flex-row items-start gap-2.5 rounded-field bg-peach-soft p-3">
              <Feather name="alert-circle" size={18} color={colors.danger} />
              <AppText className="flex-1 text-[13px] leading-[19px] text-ink">
                Please pay soon and upload your proof so your landlord can confirm it.
              </AppText>
            </View>
          ) : null}
          <DashedRule />
          <AppText weight="bold" className="text-center text-[11px] uppercase tracking-[1.5px] text-muted">
            Thank you · keep this for your records
          </AppText>
        </View>
        <TornEdge width={width} edge="bottom" />
      </View>

      <View className="flex-row gap-2.5">
        <View className="flex-1">
          <Button
            title={ActionLabel(stage)}
            variant={stage === "TO_PAY" || stage === "OVERDUE" ? "primary" : "outline"}
            icon={stage === "TO_PAY" || stage === "OVERDUE" ? "upload" : undefined}
            onPress={onOpen}
          />
        </View>
        <Pressable
          onPress={() => void Share.share({ message: BillAsText(bill) })}
          accessibilityRole="button"
          accessibilityLabel="Share this bill"
          className="h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-primary bg-white active:bg-primary-tint"
        >
          <Feather name="share-2" size={18} color={colors.primary.DEFAULT} />
        </Pressable>
      </View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-3">
      <AppText className="text-[13px] text-muted">{label}</AppText>
      <AppText weight="bold" className="text-[13px] text-ink">
        {value}
      </AppText>
    </View>
  );
}

function DashedRule() {
  return (
    <Svg width="100%" height={2} accessible={false}>
      <Line x1="0" y1="1" x2="100%" y2="1" stroke={colors.line} strokeWidth={2} strokeDasharray="6 5" />
    </Svg>
  );
}

/** A row of paper teeth: pointing up above the receipt, down below it. */
function TornEdge({ width, edge }: { width: number; edge: "top" | "bottom" }) {
  if (width === 0) return <View style={{ height: TOOTH_H }} />;
  const teeth = Math.ceil(width / TOOTH);
  let d: string;
  if (edge === "top") {
    d = `M0 ${TOOTH_H}`;
    for (let i = 0; i < teeth; i++) d += ` L${i * TOOTH + TOOTH / 2} 0 L${(i + 1) * TOOTH} ${TOOTH_H}`;
    d += " Z";
  } else {
    d = "M0 0";
    for (let i = 0; i < teeth; i++) d += ` L${i * TOOTH + TOOTH / 2} ${TOOTH_H} L${(i + 1) * TOOTH} 0`;
    d += " Z";
  }
  return (
    <Svg width={width} height={TOOTH_H} accessible={false}>
      <Path d={d} fill={colors.white} />
    </Svg>
  );
}

function DueLine(bill: Bill, stage: BillStage): string {
  if (stage === "PAID") return "Paid · confirmed by your landlord";
  if (stage === "PROOF_SENT") return "Proof sent · waiting for your landlord";
  if (!bill.due_date) return "No due date set";
  return stage === "OVERDUE" ? `Was due ${FormatDay(bill.due_date)}` : `Due ${FormatDay(bill.due_date)}`;
}

function ActionLabel(stage: BillStage): string {
  if (stage === "PAID") return "View receipt";
  if (stage === "PROOF_SENT") return "View your proof";
  if (stage === "REPLACED") return "View bill";
  return "Upload payment proof";
}

/** The bill as plain text for Share (until bills download as PDF, CAP-38). */
function BillAsText(bill: Bill): string {
  return [
    `EleConSulit: ${FormatBillMonth(bill)} electric bill`,
    `${bill.unit_name}, ${FormatDay(bill.period_start)} to ${FormatDay(bill.period_end)}`,
    `Previous reading: ${FormatKwh(Number(bill.previous_reading_kwh))} kWh`,
    `Current reading: ${FormatKwh(Number(bill.current_reading_kwh))} kWh`,
    `Used: ${FormatKwh(Number(bill.total_kwh))} kWh at ${FormatPeso(bill.rate_per_kwh)} / kWh`,
    `Total: ${FormatPeso(bill.total_amount)}`,
    bill.due_date ? `Due: ${FormatDay(bill.due_date)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
