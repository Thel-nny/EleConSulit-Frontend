import { Feather } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { colors } from "../lib/colors";
import { AppText } from "./ui/AppText";

const tabs = [
  { label: "Home", route: "/landlord/landlord-home", icon: "home" },
  { label: "Billing", route: "/landlord/landlord-billing", icon: "credit-card" },
  { label: "Messages", route: "/landlord/landlord-messages", icon: "message-square" },
  { label: "Profile", route: "/landlord/landlord-profile", icon: "user" },
] as const;

export function LandlordBottomNavBar() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const propertyId = pathname.match(/^\/landlord\/property\/([^/]+)\/(rooms|access)$/)?.[1];
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const center = width / 2;
  // The tabs already have 16 points of padding below their labels.
  const bottomPadding = Math.max(0, insets.bottom - 16);

  return (
    <View className="bg-surface pt-[21px]">
      <View
        onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
        className="min-h-[78px] flex-row items-center justify-between rounded-t-[26px] bg-white px-[14px]"
        style={[styles.bar, { paddingBottom: bottomPadding }]}
      >
        {/* Cut a curved recess out of the white bar around the raised button. */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height}>
            <Path fill={colors.surface} d={`M${center - 56} 0 C${center - 32} 0 ${center - 34} 34 ${center} 34 S${center + 32} 0 ${center + 56} 0 Z`} />
          </Svg>
        </View>
        {tabs.map((tab, index) => {
          const active = pathname.startsWith(tab.route) || (index === 0 && pathname.startsWith("/landlord/property/"));
          const color = active ? colors.primary.DEFAULT : colors.muted;
          return (
            <Pressable
              key={tab.route}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              onPress={() => { if (pathname !== tab.route) router.replace(tab.route); }}
              className="flex-1 items-center gap-1 py-4 active:opacity-60"
              style={index === 1 ? { marginRight: 68 } : undefined}
            >
              <Feather name={tab.icon} size={19} color={color} />
              <AppText weight={active ? "bold" : "semibold"} numberOfLines={1} adjustsFontSizeToFit style={{ color, fontSize: 11 }}>
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={propertyId ? "Add room" : "Add property"}
        onPress={() => propertyId ? router.push(`/landlord/property/${propertyId}/room`) : router.navigate("/landlord/property/new")}
        className="absolute top-0 h-[52px] w-[52px] items-center justify-center self-center rounded-full bg-primary-dark active:bg-primary"
        style={{ elevation: 9 }}
      >
        <Feather name="plus" size={24} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    shadowColor: colors.primary.dark,
    shadowOpacity: 0.13,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 3 },
    elevation: 7,
  },
});
