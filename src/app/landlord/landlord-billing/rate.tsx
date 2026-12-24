import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { TextField } from "../../../components/ui/TextField";
import { cycleKeys, cycleTitle, formatRate, getCycles } from "../../../lib/billingCycles";
import { validLandlordRate } from "../../../lib/landlordBilling";
import { cycleRateKey, saveCycleRate, useCycleRate } from "../../../lib/useCycleRate";

export default function ElectricityRate() {
  const { propertyId = "", cycleId = "" } = useLocalSearchParams<{ propertyId: string; cycleId: string }>();
  const client = useQueryClient();
  const cycles = useQuery({ queryKey: cycleKeys.list(propertyId), queryFn: () => getCycles(propertyId), enabled: !!propertyId });
  const cycle = cycles.data?.find((item) => item.id === cycleId);
  const saved = useCycleRate(cycleId);
  const [input, setInput] = useState<string>();
  const value = input ?? saved.data ?? "";
  const valid = validLandlordRate(value);
  const save = useMutation({
    mutationFn: () => saveCycleRate(cycleId, value),
    onSuccess: (rate) => {
      client.setQueryData(cycleRateKey(cycleId), rate);
      if (router.canGoBack()) router.back();
      else router.replace("/landlord/landlord-billing");
    },
  });

  return (
    <Screen back hero={{ title: "Electricity rate", subtitle: cycle ? cycleTitle(cycle) : undefined }}>
      {!propertyId || !cycleId ? <AppText>Choose a billing cycle first.</AppText>
        : cycles.isPending || saved.isPending ? <ActivityIndicator />
        : cycles.isError || saved.isError ? (
          <Button title="Retry loading rate" variant="outline" onPress={() => {
            void cycles.refetch();
            void saved.refetch();
          }} />
        ) : !cycle ? <AppText>Billing cycle not found.</AppText> : (
          <View className="gap-4">
            <View className="gap-4 rounded-card border border-line bg-white p-5">
              <View className="gap-1 border-b border-line pb-4">
                <AppText weight="bold" className="text-xs text-muted">
                  {cycle.rate_source === "main_bill" ? "Main bill rate" : "Provider rate"}
                </AppText>
                <AppText weight="extrabold" className="text-lg text-primary">{formatRate(cycle.rate_per_kwh)}</AppText>
              </View>
              <TextField
                label="Landlord rate (PHP per kWh)"
                icon="tag"
                autoFocus
                selectTextOnFocus
                keyboardType="decimal-pad"
                placeholder="12.38"
                value={value}
                editable={!save.isPending}
                onChangeText={(text) => setInput(text.replace(",", "."))}
                error={value && !valid ? "Enter 0.01 to 99.99 with up to two decimal places." : undefined}
              />
              <AppText className="text-sm leading-5 text-muted">
                This device will use your rate for new bills in this cycle. You can adjust it before sending. Finalized bills stay unchanged.
              </AppText>
            </View>
            {save.isError ? <AppText accessibilityRole="alert" className="text-danger">Could not save the rate. Please try again.</AppText> : null}
            <Button title="Save rate" icon="check" disabled={!valid} loading={save.isPending} onPress={() => save.mutate()} />
          </View>
        )}
    </Screen>
  );
}
