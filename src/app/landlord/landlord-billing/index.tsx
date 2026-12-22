import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { RoomBillsCard } from "../../../components/landlord-billing/RoomBillsCard";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { cycleKeys, cycleTitle, getCycles, prepareNextCycle } from "../../../lib/billingCycles";
import { errorMessage } from "../../../lib/forms";
import { getProperties } from "../../../lib/landlordProperties";

export default function LandlordBilling() {
  const properties = useQuery({ queryKey: ["landlord", "properties"], queryFn: getProperties });
  const [selected, setSelected] = useState<string>();
  const property = properties.data?.find((item) => item.id === selected) ?? properties.data?.[0];

  return (
    <Screen hero={{ eyebrow: "Landlord", title: "Billing", subtitle: "Prepare and send room bills." }}>
      <View className="gap-4">
        {properties.isPending ? <ActivityIndicator accessibilityLabel="Loading properties" /> : null}
        {properties.isError ? (
          <>
            <AppText className="text-danger">{errorMessage(properties.error)}</AppText>
            <Button title="Retry properties" variant="outline" onPress={() => void properties.refetch()} />
          </>
        ) : null}
        {properties.data?.length === 0 ? <AppText>Add a property from Home to start billing.</AppText> : null}
        {property ? (
          <>
            {properties.data?.map((item) => (
              <Button key={item.id} title={item.name} variant={item.id === property.id ? "primary" : "outline"} onPress={() => setSelected(item.id)} />
            ))}
            <PropertyBilling key={property.id} propertyId={property.id} />
          </>
        ) : null}
        <Button title="View finalized bills" icon="archive" variant="outline" onPress={() => router.push("/landlord/landlord-billing/finalized")} />
      </View>
    </Screen>
  );
}

function PropertyBilling({ propertyId }: { propertyId: string }) {
  const queryClient = useQueryClient();
  const cycles = useQuery({ queryKey: cycleKeys.list(propertyId), queryFn: () => getCycles(propertyId) });
  const [selected, setSelected] = useState<string>();
  const cycle = cycles.data?.find((item) => item.id === selected) ?? cycles.data?.[0];
  const prepare = useMutation({
    mutationFn: () => prepareNextCycle(propertyId),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: cycleKeys.list(propertyId) });
      setSelected(created.id);
    },
  });

  if (cycles.isPending) return <ActivityIndicator accessibilityLabel="Loading billing cycles" />;
  if (cycles.isError) {
    return <Button title="Retry billing cycles" variant="outline" onPress={() => void cycles.refetch()} />;
  }

  function openForm(unitId?: string) {
    if (!cycle) return;
    router.push({
      pathname: "/landlord/landlord-billing/new-bill",
      params: { propertyId, cycleId: cycle.id, ...(unitId ? { unitId } : { sendAll: "1" }) },
    });
  }

  return (
    <View className="gap-3">
      <AppText weight="bold">Billing cycle</AppText>
      {cycles.data?.map((item) => (
        <Button key={item.id} title={cycleTitle(item)} variant={item.id === cycle?.id ? "primary" : "outline"} onPress={() => setSelected(item.id)} />
      ))}
      {cycle ? <RoomBillsCard key={cycle.id} cycle={cycle} onOpenRoom={openForm} onSendAll={() => openForm()} /> : null}
      <Button title={cycle ? "Schedule next cycle" : "Prepare billing cycle"} variant="outline" loading={prepare.isPending} onPress={() => prepare.mutate()} />
      {prepare.isError ? <AppText className="text-danger">{errorMessage(prepare.error)}</AppText> : null}
    </View>
  );
}
