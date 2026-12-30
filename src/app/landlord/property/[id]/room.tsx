import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { CapacityGate } from "../../../../components/landlord-property/CapacityGate";
import { AppText } from "../../../../components/ui/AppText";
import { Button } from "../../../../components/ui/Button";
import { Checkbox } from "../../../../components/ui/Checkbox";
import { Screen } from "../../../../components/ui/Screen";
import { DateField } from "../../../../components/ui/DateField";
import { TextField } from "../../../../components/ui/TextField";
import { colors } from "../../../../lib/colors";
import { errorMessage } from "../../../../lib/forms";
import {
  METER_TYPES,
  type PropertyDetail,
  type Room,
  type SubmeterErrors,
  type SubmeterForm,
  addRoom,
  checkSubmeter,
  getProperty,
  keys,
  renameRoom,
  saveSubmeter,
  submeterForm,
  toSubmeterInput,
} from "../../../../lib/landlordProperties";
import { ManilaToday } from "../../../../lib/TenantBills";

/** Add a room (with or without its submeter), or edit one: /landlord/property/{id}/room?roomId=… */
export default function RoomScreen() {
  const { id, roomId } = useLocalSearchParams<{ id: string; roomId?: string }>();
  const form = <RoomEditor id={id} roomId={roomId} />;
  return roomId ? form : <CapacityGate id={id}>{form}</CapacityGate>;
}

function RoomEditor({ id, roomId }: { id: string; roomId?: string }) {
  const property = useQuery({ queryKey: keys.property(id), queryFn: () => getProperty(id) });
  const room = roomId ? property.data?.rooms.find((r) => r.id === roomId) : undefined;

  return (
    <Screen back>
      {property.isPending ? (
        <ActivityIndicator color={colors.primary.DEFAULT} />
      ) : property.isError ? (
        <AppText className="text-sm text-danger">{errorMessage(property.error)}</AppText>
      ) : roomId && !room ? (
        <AppText className="text-sm text-danger">Room not found.</AppText>
      ) : (
        <RoomForm property={property.data} room={room ?? null} />
      )}
    </Screen>
  );
}

function RoomForm({ property, room }: { property: PropertyDetail; room: Room | null }) {
  const queryClient = useQueryClient();
  const today = ManilaToday();
  const locked = !!room?.submeter?.has_readings;

  const [name, setName] = useState(room?.name ?? "");
  const [withMeter, setWithMeter] = useState(room ? !!room.submeter : true);
  const [meter, setMeter] = useState<SubmeterForm>(submeterForm(room?.submeter ?? null, today));
  const [nameError, setNameError] = useState("");
  const [meterErrors, setMeterErrors] = useState<SubmeterErrors>({});
  const set = (patch: Partial<SubmeterForm>) => setMeter((m) => ({ ...m, ...patch }));

  const save = useMutation({
    mutationFn: async () => {
      const submeter = withMeter ? toSubmeterInput(meter) : null;
      if (!room) return addRoom(property.id, { name: name.trim(), submeter });
      if (name.trim() !== room.name) await renameRoom(property.id, room.id, name.trim());
      if (submeter) await saveSubmeter(property.id, room.id, submeter);
    },
    // Refresh even after a half-done edit (e.g. renamed, then the submeter was refused).
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: keys.property(property.id) });
      void queryClient.invalidateQueries({ queryKey: keys.properties });
      void queryClient.invalidateQueries({ queryKey: ["landlord", "cycle-readings"] });
      void queryClient.invalidateQueries({ queryKey: ["landlord", "billing-periods", property.id] });
      void queryClient.invalidateQueries({ queryKey: ["landlord", "rooms", property.id] });
      void queryClient.invalidateQueries({ queryKey: ["landlord", "capacity"] });
    },
    onSuccess: () => router.back(),
  });

  function submit() {
    const nameProblem = name.trim() ? "" : "Enter the room's name, like Room A1.";
    const found = withMeter ? checkSubmeter(meter, today) : {};
    setNameError(nameProblem);
    setMeterErrors(found);
    if (!nameProblem && Object.keys(found).length === 0) save.mutate();
  }

  return (
    <View className="gap-5">
      <View className="gap-1">
        <AppText weight="bold" className="text-xs uppercase tracking-[2px] text-primary">
          {property.name}
        </AppText>
        <AppText weight="extrabold" accessibilityRole="header" className="text-[30px] leading-9 text-ink">
          {room ? `Edit ${room.name}` : "Add a room"}
        </AppText>
      </View>

      <TextField label="Room name" icon="grid" value={name} onChangeText={setName} placeholder="Room A1" maxLength={60} error={nameError} />

      {room?.submeter ? (
        <AppText weight="extrabold" className="mt-2 text-lg text-ink">
          Submeter
        </AppText>
      ) : (
        <Checkbox checked={withMeter} onChange={setWithMeter} accessibilityLabel="Add submeter details now">
          <AppText weight="bold" className="text-[15px] text-ink">
            Add submeter details now
          </AppText>
        </Checkbox>
      )}

      {withMeter ? (
        <View className="gap-5">
          {locked ? (
            <View className="rounded-card bg-peach-soft p-4">
              <AppText className="text-sm leading-5 text-body">
                This submeter already has readings, so its digits and starting reading are locked. Bills depend
                on them.
              </AppText>
            </View>
          ) : null}

          <View className="gap-2">
            <AppText weight="bold" className="text-xs text-muted">
              Meter type
            </AppText>
            <View className="flex-row gap-2">
              {METER_TYPES.map((t) => {
                const selected = meter.meterType === t.value;
                return (
                  <Pressable
                    key={t.value}
                    onPress={() => set({ meterType: t.value })}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    className={`flex-1 items-center rounded-full py-3 ${selected ? "bg-primary" : "border border-line bg-white"}`}
                  >
                    <AppText weight="bold" className={`text-sm ${selected ? "text-white" : "text-body"}`}>
                      {t.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <TextField label="Serial number (optional)" icon="hash" value={meter.serial} onChangeText={(serial) => set({ serial })} maxLength={60} />

          <View className="flex-row gap-4">
            <View className="flex-1">
              <TextField
                label="Digits on the meter"
                value={meter.digits}
                onChangeText={(digits) => set({ digits: digits.replace(/\D/g, "") })}
                keyboardType="number-pad"
                maxLength={1}
                editable={!locked}
                error={meterErrors.digits}
              />
            </View>
            <View className="flex-1">
              <TextField
                label="Of which decimals"
                value={meter.decimals}
                onChangeText={(decimals) => set({ decimals: decimals.replace(/\D/g, "") })}
                keyboardType="number-pad"
                maxLength={1}
                editable={!locked}
                error={meterErrors.decimals}
              />
            </View>
          </View>

          <TextField
            label="Maximum load (kW)"
            icon="zap"
            value={meter.maxLoad}
            onChangeText={(maxLoad) => set({ maxLoad })}
            placeholder="3.5"
            keyboardType="decimal-pad"
            maxLength={8}
            error={meterErrors.maxLoad}
          />
          <TextField
            label="Starting reading (kWh)"
            icon="activity"
            value={meter.initialReading}
            onChangeText={(initialReading) => set({ initialReading })}
            placeholder="01234"
            keyboardType="decimal-pad"
            maxLength={13}
            editable={!locked}
            error={meterErrors.initialReading}
          />
          <DateField
            label="Date of starting reading"
            value={meter.initialDate}
            onChange={(initialDate) => set({ initialDate })}
            max={today}
            disabled={locked}
            error={meterErrors.initialDate}
          />
        </View>
      ) : null}

      {save.isError ? (
        <AppText className="text-sm text-danger" accessibilityRole="alert">
          {errorMessage(save.error)}
        </AppText>
      ) : null}
      <Button title={room ? "Save room" : "Add room"} icon="check" onPress={submit} loading={save.isPending} />
    </View>
  );
}
