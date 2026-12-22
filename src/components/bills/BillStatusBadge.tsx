import { View } from "react-native";
import type { BillStage } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";

/** What each stage means to a tenant, and its colors. */
const STYLE: Record<BillStage, { label: string; box: string; text: string }> = {
  TO_PAY: { label: "To pay", box: "bg-glow", text: "text-primary-dark" },
  OVERDUE: { label: "Overdue", box: "bg-peach-soft", text: "text-danger" },
  PROOF_SENT: { label: "Proof sent", box: "bg-primary-tint", text: "text-primary" },
  PAID: { label: "Paid", box: "bg-primary", text: "text-white" },
  REPLACED: { label: "Replaced", box: "bg-tile", text: "text-muted" },
};

export function BillStatusBadge({ stage }: { stage: BillStage }) {
  const style = STYLE[stage];
  return (
    <View className={`self-start rounded-full px-3 py-1 ${style.box}`}>
      <AppText weight="bold" className={`text-xs ${style.text}`}>
        {style.label}
      </AppText>
    </View>
  );
}
