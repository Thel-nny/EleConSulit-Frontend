import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import {
  CanSubmitProof,
  FormatBillMonth,
  FormatDay,
  FormatPeso,
  GetBillStage,
  GetPaymentProofs,
  type Bill,
} from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { BillStatusBadge } from "./BillStatusBadge";

/** One bill in the list: month, amount, stage, and when it's due. Tap to open. */
export function BillCard({ bill, onPress }: { bill: Bill; onPress: () => void }) {
  // Proofs tell "To pay" from "Proof sent".
  const proofs = useQuery({
    queryKey: ["tenant", "bills", bill.id, "proofs"],
    queryFn: () => GetPaymentProofs(bill.id),
    enabled: CanSubmitProof(bill),
  });
  const stage = GetBillStage(bill, proofs.data?.filter((proof) => proof.review_status === "SUBMITTED").length ?? 0);
  const owed = stage === "TO_PAY" || stage === "OVERDUE";

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${FormatBillMonth(bill)} bill, ${FormatPeso(bill.total_amount)}`}
      className="flex-row items-center gap-4 overflow-hidden rounded-card border border-line bg-white p-4 active:bg-primary-tint"
    >
      {owed ? <View className="absolute bottom-0 left-0 top-0 w-1.5 bg-accent" /> : null}
      <View className="flex-1 gap-1.5">
        <AppText weight="bold" className="text-base text-ink">
          {FormatBillMonth(bill)}
        </AppText>
        <AppText weight="extrabold" className="text-xl text-ink">
          {FormatPeso(bill.total_amount)}
        </AppText>
        <View className="flex-row items-center gap-2">
          <BillStatusBadge stage={stage} />
          {owed && bill.due_date ? (
            <AppText className="text-xs text-muted">Due {FormatDay(bill.due_date)}</AppText>
          ) : null}
        </View>
      </View>
      <Feather name="chevron-right" size={20} color={colors.primary.DEFAULT} />
    </Pressable>
  );
}
