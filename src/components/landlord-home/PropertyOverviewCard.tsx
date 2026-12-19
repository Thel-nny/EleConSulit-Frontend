import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { plural } from "../../lib/landlordDashboard";
import { AppText } from "../ui/AppText";
import { MechanicalOdometer } from "./MechanicalOdometer";
import { TealGradient } from "./TealGradient";

type Props = {
  propertyCount: number;
  roomCount: number;
  kwh: number;
  periodLabel: string;
  /** "+ Add": opens property registration. */
  onAdd: () => void;
};

export function PropertyOverviewCard({ propertyCount, roomCount, kwh, periodLabel, onAdd }: Props) {
  return (
    <View className="gap-5 overflow-hidden rounded-[32px] bg-primary-dark px-5 pb-5 pt-6">
      <TealGradient id="overview" grid />

      <View className="flex-row items-center justify-between">
        <AppText weight="bold" className="text-xs uppercase tracking-[2px] text-glow">
          Property overview
        </AppText>
        <View className="rounded-full bg-white/10 px-3.5 py-1.5">
          <AppText weight="bold" className="text-[13px] text-accent">
            {plural(propertyCount, "property", "properties")}
          </AppText>
        </View>
      </View>

      <AppText weight="extrabold" className="text-[32px] leading-[38px] text-white">
        {plural(roomCount, "Room")}
      </AppText>

      <MechanicalOdometer kwh={kwh} periodLabel={periodLabel} />

      <View className="mt-2 flex-row items-center justify-between gap-3">
        <AppText className="flex-1 text-[15px] leading-5 text-glow">with registered{"\n"}submeters</AppText>
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Add property"
          className="h-[52px] flex-row items-center gap-2 rounded-full bg-white px-6 active:bg-primary-tint"
        >
          <Feather name="plus" size={20} color={colors.ink} />
          <AppText weight="bold" className="text-base text-ink">
            Add
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}
