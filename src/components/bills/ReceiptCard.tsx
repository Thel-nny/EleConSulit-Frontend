import { useState } from "react";
import { Share, View } from "react-native";
import { FormatDay, FormatPeso, ReceiptAsText, type Bill, type Receipt } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/IconTile";

/** Payment acknowledgment with the non-BIR disclaimer; Download shares it as text for now. */
export function ReceiptCard({ receipt, bill }: { receipt: Receipt; bill: Bill }) {
  const [failed, setFailed] = useState(false);

  async function Download() {
    setFailed(false);
    try {
      await Share.share({
        title: `Payment acknowledgment ${receipt.receipt_number}`,
        message: ReceiptAsText(receipt, bill),
      });
    } catch {
      setFailed(true);
    }
  }

  return (
    <View className="gap-4 rounded-card border border-line bg-white p-4">
      <View className="flex-row items-center gap-3">
        <IconTile icon="check-circle" tone="solid" round />
        <View className="flex-1">
          <AppText weight="bold" className="text-base text-ink">
            Payment acknowledged
          </AppText>
          <AppText className="text-sm text-muted">Receipt no. {receipt.receipt_number}</AppText>
        </View>
      </View>

      <View className="gap-2.5 rounded-field bg-surface p-4">
        <Row label="Bill" value={receipt.bill_id} />
        <Row label="Amount paid" value={FormatPeso(receipt.amount)} strong />
        <Row label="Payment date" value={FormatDay(receipt.payment_date)} />
        <Row label="Paid by" value={receipt.payer_name} />
        <Row label="Received by" value={receipt.payee_name} />
        <Row
          label="Issued"
          value={new Date(receipt.issued_at).toLocaleString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        />
      </View>

      <AppText className="text-xs leading-5 text-muted">{receipt.disclaimer}</AppText>

      {failed ? <AppText className="text-sm text-danger">Couldn&apos;t open the share menu. Try again.</AppText> : null}
      <Button title="Download acknowledgment" icon="download" variant="outline" onPress={() => void Download()} />
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View className="flex-row justify-between gap-4">
      <AppText className="text-sm text-muted">{label}</AppText>
      <AppText weight={strong ? "extrabold" : "semibold"} className="flex-1 text-right text-sm text-ink">
        {value}
      </AppText>
    </View>
  );
}
