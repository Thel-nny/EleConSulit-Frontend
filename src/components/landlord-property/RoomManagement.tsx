import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import { pendingRequests } from "../../lib/joinRequests";
import { deviceLabels, type ManagedRoom, useCapacity, useRooms } from "../../lib/roomManagement";
import { ManilaTime } from "../../lib/TenantDashboard";
import { ManilaToday } from "../../lib/TenantBills";
import { TealGradient } from "../landlord-home/TealGradient";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { Screen } from "../ui/Screen";

export function RoomHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const requests = useQuery({ ...pendingRequests, refetchInterval: 30_000 });
  return (
    <View className="-mx-1 mb-2 overflow-hidden rounded-[30px] bg-primary-dark px-[22px] pb-7 pt-4">
      <TealGradient id="room-header" />
      <View className="mb-1 flex-row items-center justify-between">
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.dismissTo("/landlord/landlord-home")}>
          <AppText weight="bold" className="text-[14px] text-white underline">← My properties</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Tenant requests" onPress={() => router.push("/landlord/requests")} className="h-[44px] w-[44px] items-center justify-center rounded-full bg-white/10">
          <Feather name="bell" color={colors.white} size={18} />
          {!!requests.data?.length && <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-peach" />}
        </Pressable>
      </View>
      <AppText weight="bold" className="text-[13px] text-glow-soft">{subtitle}</AppText>
      <AppText accessibilityRole="header" weight="extrabold" className="text-[28px] leading-[36px] text-white">{title}</AppText>
    </View>
  );
}

export function Health({ room }: { room: ManagedRoom }) {
  const active = room.health === "READING";
  const last = room.last_reading;
  const date = last && new Date(last);
  const day = date && (date.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }) === ManilaToday()
    ? "today" : date.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" }));
  return (
    <>
      <View className={`rounded-full px-4 py-1.5 ${active ? "bg-[#DEF4E9]" : "bg-peach-soft"}`}>
        <AppText weight="bold" className={`text-[13px] ${active ? "text-[#006149]" : "text-[#A33313]"}`}>
          ● {deviceLabels[room.health]}
        </AppText>
      </View>
      <AppText className="text-[13px] text-muted">{last ? `Last reading ${day}, ${ManilaTime(last)}` : "No device readings yet"}</AppText>
    </>
  );
}

export function RoomManagement({ id }: { id: string }) {
  const rooms = useRooms(id);
  const plan = useCapacity(id);
  const property = rooms.data;
  const limit = plan.data?.limit;
  const full = limit !== undefined && (property?.rooms.length ?? 0) >= limit;
  return (
    <Screen aboveTabs>
      {rooms.isPending ? <ActivityIndicator /> : rooms.isError ? (
        <View className="gap-3">
          <AppText className="text-danger">{errorMessage(rooms.error)}</AppText>
          <Button title="Retry" onPress={() => void rooms.refetch()} />
        </View>
      ) : property && (
        <View className="gap-[12px]">
          <RoomHeader title={property.name} subtitle={property.address} />
          <View className="flex-row items-center justify-between">
            <AppText className="text-[14px] text-muted">{property.rooms.length}{limit ? ` of ${limit}` : ""} rooms used</AppText>
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push(`/landlord/property/${id}/edit`)}>
              <AppText weight="bold" className="text-[13px] text-primary">Edit property</AppText>
            </Pressable>
          </View>
          {property.rooms.map(room => (
            <Pressable
              key={room.id} accessibilityRole="button"
              onPress={() => router.push({ pathname: "/landlord/property/[id]/access", params: { id, roomId: room.id } })}
              className="gap-[8px] rounded-[26px] border border-line bg-white p-[19px] active:bg-accent-soft"
            >
              <View className="flex-row items-center gap-1">
                <AppText weight="extrabold" className="shrink text-[18px] text-ink">{room.name}</AppText>
                <Feather name="chevron-right" size={16} color={colors.primary.dark} />
              </View>
              <AppText className="text-[14px] text-muted">{room.tenant_name ?? "Vacant"}</AppText>
              <Health room={room} />
            </Pressable>
          ))}
          {!property.rooms.length && <AppText className="py-4 text-center text-muted">Add a room to register its submeter and invite a tenant.</AppText>}
          <Button variant="outline" title={full ? "Extra room subscription" : "Add room"} icon="plus" onPress={() => router.push(`/landlord/property/${id}/room`)} />
        </View>
      )}
    </Screen>
  );
}
