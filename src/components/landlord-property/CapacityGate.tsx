import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { api } from "../../lib/api";
import { errorMessage } from "../../lib/forms";
import { type Capacity, capacityParams, useCapacity } from "../../lib/roomManagement";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { Screen } from "../ui/Screen";

export function CapacityGate({ id, children }: { id?: string; children: ReactNode }) {
  const plan = useCapacity(id);
  const client = useQueryClient();
  const item = id ? "room" : "property";
  const request = useMutation({
    mutationFn: () => api<Capacity>("/v1/subscriptions" + capacityParams(id), { method: "POST" }),
    onSettled: () => client.invalidateQueries({ queryKey: ["landlord", "capacity"] }),
  });
  if (plan.data && plan.data.used < plan.data.limit) return <>{children}</>;
  return (
    <Screen back aboveTabs>
      {plan.isPending ? <ActivityIndicator /> : plan.isError ? (
        <View className="gap-3">
          <AppText className="text-danger">{errorMessage(plan.error)}</AppText>
          <Button title="Retry" onPress={() => void plan.refetch()} />
        </View>
      ) : (
        <View className="gap-4 rounded-card border border-line bg-white p-5">
          <AppText weight="extrabold" className="text-[24px] text-ink">Extra {item} subscription</AppText>
          <AppText className="text-[15px] text-body">
            {id ? "Each property includes five rooms." : "Your account includes one property."} You’re using {plan.data.used} of {plan.data.limit} slots.
          </AppText>
          <AppText className="text-[14px] text-muted">
            {plan.data.pending ? "Your request is awaiting administrator approval. This page will update when it’s approved." :
              `Request one additional ${item}${id ? " for this property" : ""}. An administrator will review your request. No payment is taken here.`}
          </AppText>
          {plan.data.pending ? <Button title="Check status" variant="outline" onPress={() => void plan.refetch()} /> :
            <Button title="Request subscription" loading={request.isPending} onPress={() => request.mutate()} />}
          {request.error && <AppText className="text-danger">{errorMessage(request.error)}</AppText>}
        </View>
      )}
    </Screen>
  );
}
