import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { toQR } from "toqr";
import { MeterHistory } from "../../../../components/landlord-property/MeterHistory";
import { Health, RoomHeader } from "../../../../components/landlord-property/RoomManagement";
import { AppText } from "../../../../components/ui/AppText";
import { Button } from "../../../../components/ui/Button";
import { Screen } from "../../../../components/ui/Screen";
import { api } from "../../../../lib/api";
import { colors } from "../../../../lib/colors";
import { errorMessage } from "../../../../lib/forms";
import { pendingRequests } from "../../../../lib/joinRequests";
import { useRooms } from "../../../../lib/roomManagement";

type Invitation = { room_id: string; code: string; qr_payload: string };

function InviteQR({ payload }: { payload: string }) {
  const pixels = toQR(payload);
  const side = Math.sqrt(pixels.length);
  let path = "";
  pixels.forEach((dark, index) => {
    if (dark) path += `M${index % side} ${Math.floor(index / side)}h1v1h-1z`;
  });
  // Keep four white modules clear around the symbol for the camera.
  return (
    <View className="aspect-square w-full max-w-[231px] self-center bg-white">
      <Svg width="100%" height="100%" viewBox={`-4 -4 ${side + 8} ${side + 8}`}>
        <Path d={path} fill={colors.ink} />
      </Svg>
    </View>
  );
}

export default function RoomAccess() {
  const { id, roomId } = useLocalSearchParams<{ id: string; roomId: string }>();
  const client = useQueryClient();
  const [tab, setTab] = useState<"tenant" | "ocr" | "forecasts">("tenant");
  const list = useRooms(id);
  const room = list.data?.rooms.find(r => r.id === roomId);
  const requests = useQuery(pendingRequests);
  const pending = requests.data?.filter(r => r.room_id === roomId).length ?? 0;
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: ["landlord", "rooms", id] }),
    client.invalidateQueries({ queryKey: pendingRequests.queryKey }),
    client.invalidateQueries({ queryKey: ["landlord", "cycle-readings"] }),
  ]);
  const invite = useMutation({
    mutationFn: () => api<Invitation>(`/v1/rooms/${encodeURIComponent(roomId)}/join-code`, { method: "POST" }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (assignment: string) => api<void>(`/v1/rooms/${encodeURIComponent(roomId)}/tenants/${encodeURIComponent(assignment)}`, { method: "DELETE" }),
    onSuccess: () => { invite.reset(); return refresh(); },
  });
  const code = invite.data?.room_id === roomId && room?.has_invite ? invite.data : null;

  function generate() {
    if (!room?.has_invite && !pending) return invite.mutate();
    Alert.alert("Replace invitation?", "The old QR and code will stop working. Pending requests for this room will be declined.", [
      { text: "Cancel", style: "cancel" },
      { text: "New code", onPress: () => invite.mutate() },
    ]);
  }

  if (!room || !list.data || list.isError) {
    return (
      <Screen back aboveTabs>
        {list.isPending ? <ActivityIndicator /> : <AppText className="text-danger">{list.error ? errorMessage(list.error) : "Room not found."}</AppText>}
      </Screen>
    );
  }
  const assignment = room.assignment_id;
  return (
    <Screen aboveTabs>
      <View className="gap-[12px]">
        <RoomHeader title={tab === "tenant" ? "Room access" : "Submeter history"} subtitle={list.data.name} />
        <Button title="← All rooms" variant="outline" onPress={() => router.canGoBack() ? router.back() : router.replace(`/landlord/property/${id}/rooms`)} />
        <View className="gap-2 rounded-[26px] border border-line bg-white p-[19px]">
          <AppText weight="extrabold" className="text-[22px] text-ink">{room.name}</AppText>
          <Health room={room} />
        </View>
        <View accessibilityRole="tablist" className="flex-row rounded-full bg-tile p-1">
          {(["tenant", "ocr", "forecasts"] as const).map(key => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === key }}
              onPress={() => setTab(key)}
              className={`min-h-[44px] flex-1 items-center justify-center rounded-full px-1 ${tab === key ? "bg-primary-dark" : ""}`}
            >
              <AppText weight="bold" className={`text-center text-[13px] ${tab === key ? "text-white" : "text-primary-dark"}`}>
                {key === "tenant" ? "Tenant" : key === "ocr" ? "OCR readings" : "Forecasts"}
              </AppText>
            </Pressable>
          ))}
        </View>
        {tab === "tenant" ? (
          <View className="gap-3 rounded-[26px] border border-line bg-white p-[19px]">
            {assignment ? (
              <>
                <AppText weight="bold" className="text-[14px] text-muted">Connected tenant</AppText>
                <AppText weight="extrabold" className="text-[20px] text-ink">{room.tenant_name}</AppText>
                <Button title="Remove tenant" variant="outline" loading={remove.isPending} onPress={() =>
                  Alert.alert("Remove tenant?", `${room.tenant_name} will immediately lose access to ${room.name}, including its readings and bills.`, [
                    { text: "Cancel", style: "cancel" },
                    { text: "Remove", style: "destructive", onPress: () => remove.mutate(assignment) },
                  ])} />
              </>
            ) : (
              <>
                <AppText weight="extrabold" className="text-center text-[18px] text-ink">Invite a tenant</AppText>
                {code && (
                  <>
                    <InviteQR payload={code.qr_payload} />
                    <AppText className="text-center text-[14px] text-muted">Scan the QR or enter this code</AppText>
                    <AppText selectable weight="extrabold" className="text-center text-[28px] tracking-[2px] text-ink">{code.code}</AppText>
                  </>
                )}
                <AppText className="text-center text-[13px] text-muted">
                  {room.has_invite && !code ? "An invitation is active. Generate a new code to replace it." : "One tenant only. Approve their request to grant access."}
                </AppText>
                {pending > 0 && <Button title={`Review requests (${pending})`} onPress={() => router.push("/landlord/requests")} />}
                <Button title={room.has_invite ? "New code" : "Generate QR and code"} loading={invite.isPending} variant="outline" onPress={generate} />
              </>
            )}
            {(invite.error || remove.error) && <AppText className="text-danger">{errorMessage(invite.error ?? remove.error)}</AppText>}
          </View>
        ) : (
          <MeterHistory key={roomId + tab} propertyId={id} roomId={roomId} kind={tab} />
        )}
        <Button title="Edit room and submeter" variant="outline" onPress={() => router.push(`/landlord/property/${id}/room?roomId=${roomId}`)} />
      </View>
    </Screen>
  );
}
