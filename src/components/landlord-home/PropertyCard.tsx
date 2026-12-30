import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { plural } from "../../lib/landlordDashboard";
import type { PropertySummary } from "../../lib/landlordProperties";
import { AppText } from "../ui/AppText";
import { TealGradient } from "./TealGradient";

type Props = {
  property: PropertySummary;
  dark: boolean;
  onPress: (property: PropertySummary) => void;
  onPressActions: (property: PropertySummary) => void;
};

export function PropertyCard({ property, dark, onPress, onPressActions }: Props) {
  const rooms = plural(property.room_count, "registered room");
  return (
    <View className="w-[48.3%] rounded-[26px]" style={{
      backgroundColor: dark ? colors.primary.dark : colors.white,
      shadowColor: colors.primary.dark, shadowOpacity: 0.08, shadowRadius: 10,
      shadowOffset: { width: 0, height: 5 }, elevation: 3,
    }}>
      <Pressable
        onPress={() => onPress(property)}
        onLongPress={() => onPressActions(property)}
        accessibilityRole="button"
        accessibilityLabel={`${property.name}, ${property.address}, ${rooms}. Manage rooms`}
        accessibilityHint="Long press for property options"
        className={`min-h-[166px] grow justify-between gap-3 overflow-hidden rounded-[26px] p-[16px] active:opacity-80 ${dark ? "" : "border border-line"}`}
      >
        {dark && <TealGradient id={`property-${property.id}`} />}
        <View className={`h-[42px] w-[42px] items-center justify-center rounded-field ${dark ? "bg-white/10" : "bg-primary-tint"}`}>
          <MaterialCommunityIcons name="office-building-outline" size={22} color={dark ? colors.glow.DEFAULT : colors.primary.DEFAULT} />
        </View>
        <View className="gap-1">
          <AppText weight="extrabold" className={`text-[15px] leading-[18px] ${dark ? "text-white" : "text-ink"}`}>
            {property.name}
          </AppText>
          <AppText className={`text-[11px] ${dark ? "text-glow-soft" : "text-muted"}`} numberOfLines={2}>
            {property.address}
          </AppText>
          <AppText weight="bold" className={`mt-0.5 text-[12px] ${dark ? "text-glow-soft" : "text-primary"}`}>
            {rooms}
          </AppText>
        </View>
      </Pressable>
    </View>
  );
}
