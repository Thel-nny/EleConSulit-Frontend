import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { BillCard } from "../../../components/bills/BillCard";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { colors } from "../../../lib/colors";
import { GetTenantBills } from "../../../lib/TenantBills";

/** The tenant's bills, newest first. */
export default function TenantBills() {
  const queryClient = useQueryClient();
  const bills = useQuery({ queryKey: ["tenant", "bills"], queryFn: GetTenantBills });

  return (
    <Screen hero={{ eyebrow: "Billing", title: "Your bills", subtitle: "Pay, send proof, and keep your receipts." }}>
      <View className="mt-2 gap-3">
        <Button title="Refresh bills" icon="refresh-cw" variant="outline" loading={bills.isRefetching}
          onPress={() => void queryClient.invalidateQueries({ queryKey: ["tenant", "bills"] })} />
        {bills.isPending ? (
          <View className="items-center py-12">
            <ActivityIndicator color={colors.primary.DEFAULT} />
          </View>
        ) : bills.isError ? (
          <View className="gap-3 rounded-card border border-line bg-white p-4">
            <AppText className="text-sm text-muted">We couldn&apos;t load your bills.</AppText>
            <Button title="Try again" variant="outline" onPress={() => void bills.refetch()} />
          </View>
        ) : bills.data.length === 0 ? (
          <View className="rounded-card border border-line bg-white p-4">
            <AppText className="text-sm text-muted">
              No bills yet. Your landlord sends your bill after each cutoff date.
            </AppText>
          </View>
        ) : (
          bills.data.map((bill, index) => (
            <Rise key={bill.id} delay={index * 60}>
              <BillCard
                bill={bill}
                onPress={() => router.push({ pathname: "/tenant/bills/[id]", params: { id: bill.id } })}
              />
            </Rise>
          ))
        )}
      </View>
    </Screen>
  );
}
