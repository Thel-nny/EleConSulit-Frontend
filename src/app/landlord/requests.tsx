import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { IconTile } from "../../components/ui/IconTile";
import { api } from "../../lib/api";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import { pendingRequests, type JoinRequest } from "../../lib/joinRequests";

/**
 * Tenants who scanned one of this landlord's room QR codes and are waiting.
 * Approve -> the backend creates the tenant's room assignment and emails them.
 */
export default function JoinRequests() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState("");

  const requests = useQuery(pendingRequests);

  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      api<JoinRequest>(`/v1/join-requests/${id}/${approve ? "approve" : "decline"}`, { method: "POST" }),
    onMutate: () => setActionError(""),
    onError: (e) => setActionError(errorMessage(e)),
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: pendingRequests.queryKey }),
      queryClient.invalidateQueries({ queryKey: ["landlord", "rooms"] }),
      queryClient.invalidateQueries({ queryKey: ["landlord", "cycle-readings"] }),
    ]),
  });

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerClassName="gap-4 p-6"
      refreshControl={
        <RefreshControl refreshing={requests.isRefetching} onRefresh={() => void requests.refetch()} />
      }
    >
      <AppText className="text-[15px] leading-[22px] text-muted">
        Tenants who scanned your room QR codes. Approve only people who really live in that room.
      </AppText>

      {actionError ? (
        <AppText className="text-sm text-danger" accessibilityRole="alert">
          {actionError}
        </AppText>
      ) : null}

      {requests.isPending ? (
        <ActivityIndicator color={colors.primary.DEFAULT} />
      ) : requests.isError ? (
        <View className="gap-3">
          <AppText className="text-sm text-danger">{errorMessage(requests.error)}</AppText>
          <Button title="Try again" variant="outline" onPress={() => void requests.refetch()} />
        </View>
      ) : requests.data.length === 0 ? (
        <View className="items-center gap-3 rounded-card border border-line bg-white p-6">
          <IconTile icon="inbox" tone="neutral" />
          <AppText weight="bold" className="text-base text-ink">
            No requests waiting
          </AppText>
        </View>
      ) : (
        requests.data.map((r) => {
          const busy = decide.isPending && decide.variables?.id === r.id;
          return (
            <View key={r.id} className="gap-3 rounded-card border border-line bg-white p-5">
              <View className="gap-1">
                <AppText weight="bold" className="text-base text-ink">
                  {r.tenant_name}
                </AppText>
                <AppText className="text-sm text-muted">{r.tenant_email}</AppText>
                <AppText weight="semibold" className="text-sm text-body">
                  {r.room_name} · {r.property_name}
                </AppText>
              </View>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Button
                    title="Decline"
                    variant="outline"
                    disabled={decide.isPending}
                    onPress={() => decide.mutate({ id: r.id, approve: false })}
                  />
                </View>
                <View className="flex-1">
                  <Button
                    title="Approve"
                    loading={busy}
                    disabled={decide.isPending}
                    onPress={() => decide.mutate({ id: r.id, approve: true })}
                  />
                </View>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}
