import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { colors } from "../../../lib/colors";
import { FormatBillMonth, FormatPeso, GetTenantBills } from "../../../lib/TenantBills";

export default function LandlordBills() {
  const bills = useQuery({ queryKey: ["landlord", "bills"], queryFn: GetTenantBills });
  const finalized = bills.data?.filter((bill) => bill.status !== "DRAFT");
  return (
    <Screen back hero={{ eyebrow: "Landlord", title: "Finalized bills", subtitle: "Download or share the exact saved version." }}>
      <View className="gap-3">
        {bills.isPending ? <ActivityIndicator color={colors.primary.DEFAULT} /> : null}
        {bills.isError ? (
          <View className="gap-3 rounded-card border border-line bg-white p-4">
            <AppText className="text-sm text-danger">Bills could not be loaded.</AppText>
            <Button title="Try again" variant="outline" icon="refresh-cw" onPress={() => void bills.refetch()} />
          </View>
        ) : null}
        {finalized?.length === 0 ? (
          <View className="rounded-card border border-line bg-white p-5">
            <AppText weight="bold" className="text-base text-ink">No finalized bills yet</AppText>
            <AppText className="mt-1 text-sm text-muted">Bills appear here after they are sent to a tenant.</AppText>
          </View>
        ) : null}
        {finalized?.map((bill) => (
          <Pressable
            key={bill.id}
            accessibilityRole="button"
            accessibilityLabel={`${bill.unit_name}, ${FormatBillMonth(bill)}, version ${bill.version}`}
            onPress={() => router.push(`/landlord/landlord-billing/${bill.id}`)}
            className="flex-row items-center gap-3 rounded-card border border-line bg-white p-4 active:bg-surface"
          >
            <View className="flex-1 gap-1">
              <AppText weight="extrabold" className="text-base text-ink">{bill.unit_name}</AppText>
              <AppText className="text-sm text-muted">{FormatBillMonth(bill)} · Version {bill.version}</AppText>
              <AppText weight="bold" className="text-primary">{FormatPeso(bill.total_amount)}</AppText>
            </View>
            <Feather name="chevron-right" size={20} color={colors.faint} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
