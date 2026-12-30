import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { closeCycle, cycleKeys, recordMainBill, type BillingCycle } from "../../lib/billingCycles";
import { errorMessage } from "../../lib/forms";
import { readingKeys, refreshDrafts } from "../../lib/landlordBilling";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { TextField } from "../ui/TextField";

export function CutoffActions({ cycle, pending }: { cycle: BillingCycle; pending: boolean }) {
  const client = useQueryClient();
  const [amount, setAmount] = useState("");
  const [kwh, setKwh] = useState("");
  const close = cycle.status === "OPEN";
  const enterBill = !close && cycle.rate_source !== "main_bill";
  const valid = /^\d{1,10}(\.\d{1,2})?$/.test(amount) && Number(amount) > 0
    && /^\d{1,9}(\.\d{1,3})?$/.test(kwh) && Number(kwh) > 0;
  const save = useMutation({
    mutationFn: async () => {
      if (close) await closeCycle(cycle.id);
      else if (enterBill) await recordMainBill(cycle.id, amount, kwh);
      else await refreshDrafts(cycle.id);
    },
    onSettled: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: cycleKeys.list(cycle.property_id) }),
        client.invalidateQueries({ queryKey: readingKeys.cycle(cycle.id) }),
      ]);
    },
  });
  if (!close && !enterBill && !pending) return null;

  return (
    <View className="gap-3 rounded-card border border-line bg-white p-4">
      {close ? <AppText>Closing prepares draft bills and schedules the next cycle if needed.</AppText>
        : enterBill ? (
          <>
            <AppText>Enter the utility bill for this cycle to calculate the provider rate.</AppText>
            <TextField label="Main bill amount (PHP)" keyboardType="decimal-pad" value={amount}
              editable={!save.isPending} onChangeText={text => setAmount(text.trim().replace(",", "."))} />
            <TextField label="Main meter consumption (kWh)" keyboardType="decimal-pad" value={kwh}
              editable={!save.isPending} onChangeText={text => setKwh(text.trim().replace(",", "."))} />
            {amount && kwh && !valid ? <AppText>Enter positive values with up to two decimal places for PHP and three for kWh.</AppText> : null}
          </>
        ) : <AppText>Some bills need approved meter readings. Check again once the readings are available.</AppText>}
      {save.isError ? <AppText accessibilityRole="alert" className="text-danger">{errorMessage(save.error)}</AppText> : null}
      <Button title={close ? "Close billing cycle" : enterBill ? "Save main bill" : "Refresh draft readings"}
        disabled={enterBill && !valid} loading={save.isPending} onPress={() => save.mutate()} />
    </View>
  );
}
