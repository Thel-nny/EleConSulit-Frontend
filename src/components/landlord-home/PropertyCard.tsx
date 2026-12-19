import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { plural } from "../../lib/landlordDashboard";
import type { PropertySummary } from "../../lib/landlordProperties";
import { AppText } from "../ui/AppText";
import { TealGradient } from "./TealGradient";

type Props = {
  property: PropertySummary;
  /** Deep-teal gradient card; the design alternates light and dark. */
  dark?: boolean;
  onPress: (property: PropertySummary) => void;
  /** The "⋯" button: opens the property's quick-actions menu. */
  onPressActions: (property: PropertySummary) => void;
};

export function PropertyCard({ property, dark, onPress, onPressActions }: Props) {
  const rooms = plural(property.room_count, "registered room");

  return (
    <Pressable
      onPress={() => onPress(property)}
      accessibilityRole="button"
      accessibilityLabel={`${property.name}, ${property.address}, ${rooms}. Manage rooms`}
      className={`min-h-[220px] flex-1 justify-between overflow-hidden rounded-[28px] p-5 ${
        dark ? "bg-primary-dark active:opacity-90" : "border border-line bg-white active:bg-surface"
      }`}
    >
      {dark ? <TealGradient id={`property-${property.id}`} /> : null}

      <View className="flex-row items-start justify-between">
        <View
          className={`h-[52px] w-[52px] items-center justify-center rounded-field ${dark ? "bg-white/10" : "bg-primary-tint"}`}
        >
          <Feather name="grid" size={22} color={dark ? colors.glow.DEFAULT : colors.primary.DEFAULT} />
        </View>
        <Pressable
          onPress={() => onPressActions(property)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${property.name}`}
          className={`h-9 w-9 items-center justify-center rounded-full ${dark ? "active:bg-white/15" : "active:bg-primary-tint"}`}
        >
          <Feather name="more-vertical" size={20} color={dark ? colors.white : colors.ink} />
        </Pressable>
      </View>

      <View className="mt-10 gap-1">
        <AppText weight="extrabold" className={`text-lg leading-6 ${dark ? "text-white" : "text-ink"}`}>
          {property.name}
        </AppText>
        <AppText className={`text-sm ${dark ? "text-glow" : "text-muted"}`} numberOfLines={2}>
          {property.address}
        </AppText>
        <AppText weight="bold" className={`mt-2 text-[15px] ${dark ? "text-accent" : "text-primary"}`}>
          {rooms}
        </AppText>
      </View>
    </Pressable>
  );
}
