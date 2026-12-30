import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { DateField } from "../../components/ui/DateField";
import { api } from "../../lib/api";
import { errorMessage } from "../../lib/forms";
import { useSession } from "../../lib/session";
import { ManilaToday } from "../../lib/TenantBills";

type Request = { id: string; landlord: string; property_name: string | null };
const key = ["admin", "subscriptions"];

function Review({ request }: { request: Request }) {
  const client = useQueryClient();
  const [expiry, setExpiry] = useState("");
  const decision = useMutation({
    mutationFn: (approve: boolean) => api(`/v1/admin/subscriptions/${request.id}`, {
      method: "PUT",
      body: JSON.stringify({ expires_at: approve ? `${expiry}T23:59:59+08:00` : null }),
    }),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return (
    <View className="gap-3 rounded-card border border-line bg-white p-5">
      <AppText weight="bold" className="text-[17px] text-ink">{request.property_name ? `Extra room at ${request.property_name}` : "Extra property"}</AppText>
      <AppText className="text-muted">{request.landlord}</AppText>
      <DateField label="Active through (Manila)" value={expiry} onChange={setExpiry} min={ManilaToday()} />
      <Button title="Approve subscription" disabled={!expiry || decision.isPending} onPress={() => decision.mutate(true)} />
      <Button title="Decline" variant="outline" disabled={decision.isPending} onPress={() => decision.mutate(false)} />
      {decision.error && <AppText className="text-danger">{errorMessage(decision.error)}</AppText>}
    </View>
  );
}

export default function AdminHome() {
  const { me, signOut } = useSession();
  const requests = useQuery({ queryKey: key, queryFn: () => api<Request[]>("/v1/admin/subscriptions"), refetchInterval: 30_000 });
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="gap-4 p-6">
        <AppText weight="extrabold" className="text-[24px] text-ink">Subscription requests</AppText>
        {requests.isPending && <ActivityIndicator />}
        {requests.error && <AppText className="text-danger">{errorMessage(requests.error)}</AppText>}
        {requests.data?.length === 0 && <AppText className="text-muted">No requests waiting.</AppText>}
        {requests.data?.map(request => <Review key={request.id} request={request} />)}
        <Button title="Refresh requests" variant="outline" onPress={() => void requests.refetch()} />
        <AppText className="text-muted">{me?.display_name} · Use the web dashboard for other admin tools.</AppText>
        <Button title={me?.mobile ? "Recovery mobile" : "Add a recovery mobile"} variant="outline" onPress={() => router.push("/recovery-mobile")} />
        <Button title="Sign out" variant="outline" onPress={() => void signOut()} />
      </ScrollView>
    </SafeAreaView>
  );
}
