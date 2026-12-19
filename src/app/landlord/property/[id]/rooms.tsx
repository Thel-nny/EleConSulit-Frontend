import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { AppText } from "../../../../components/ui/AppText";
import { Button } from "../../../../components/ui/Button";
import { IconTile } from "../../../../components/ui/IconTile";
import { Screen } from "../../../../components/ui/Screen";
import { colors } from "../../../../lib/colors";
import { errorMessage } from "../../../../lib/forms";
import { METER_TYPES, type Room, getProperty, keys } from "../../../../lib/landlordProperties";

function meterSummary(room: Room): string {
  const m = room.submeter;
  if (!m) return "No submeter yet";
  const type = METER_TYPES.find((t) => t.value === m.meter_type)?.label ?? m.meter_type;
  return `${type} · ${m.num_digits} digits · started at ${Number(m.initial_reading_kwh).toFixed(m.decimal_places)} kWh`;
}

/** "Manage Rooms/Submeters" from a property's quick-actions menu, or tapping the property. */
export default function ManageRooms() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const property = useQuery({ queryKey: keys.property(id), queryFn: () => getProperty(id) });
  const addRoom = () => router.push(`/landlord/property/${id}/room`);

  return (
    <Screen back footer={property.data ? <Button title="Add room" icon="plus" onPress={addRoom} /> : undefined}>
      {property.isPending ? (
        <ActivityIndicator color={colors.primary.DEFAULT} />
      ) : property.isError ? (
        <AppText className="text-sm text-danger">{errorMessage(property.error)}</AppText>
      ) : (
        <View className="gap-4">
          <View className="gap-1">
            <AppText weight="bold" className="text-xs uppercase tracking-[2px] text-primary">
              Rooms & submeters
            </AppText>
            <AppText weight="extrabold" accessibilityRole="header" className="text-[30px] leading-9 text-ink">
              {property.data.name}
            </AppText>
            <AppText className="text-[15px] text-muted">{property.data.address}</AppText>
          </View>

          <View className="rounded-card bg-accent-soft p-4">
            <AppText className="text-sm leading-5 text-body">
              Readings and bills are matched to rooms through their submeter. Pairing the camera device is
              done by the administrator.
            </AppText>
          </View>

          {property.data.rooms.length === 0 ? (
            <View className="items-center gap-3 rounded-card border border-line bg-white p-6">
              <IconTile icon="grid" />
              <AppText weight="bold" className="text-base text-ink">
                No rooms yet
              </AppText>
              <AppText className="text-center text-sm text-muted">Add each rentable room and its submeter.</AppText>
            </View>
          ) : (
            property.data.rooms.map((room) => (
              <Pressable
                key={room.id}
                onPress={() => router.push(`/landlord/property/${id}/room?roomId=${room.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`${room.name}, ${meterSummary(room)}. Edit`}
                className="flex-row items-center gap-3.5 rounded-card border border-line bg-white p-4 active:bg-surface"
              >
                <IconTile icon={room.submeter ? "activity" : "alert-circle"} tone={room.submeter ? "tint" : "warm"} />
                <View className="flex-1 gap-0.5">
                  <AppText weight="extrabold" className="text-base text-ink">
                    {room.name}
                  </AppText>
                  <AppText className="text-[13px] text-muted">{meterSummary(room)}</AppText>
                </View>
                <Feather name="chevron-right" size={20} color={colors.ink} />
              </Pressable>
            ))
          )}
        </View>
      )}
    </Screen>
  );
}
