import { Feather } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "../../components/ui/AppText";
import { colors } from "../../lib/colors";

const tabs = [
  { label: "Home", route: "/landlord/landlord-home", icon: "home" },
  {label: "Billing", route: "/landlord/landlord-billing", icon: "credit-card",},
  { label: "Messages", route: "/landlord/landlord-messages", icon: "mail" },
  { label: "Profile", route: "/landlord/landlord-profile", icon: "user" },
] as const;

export function LandlordBottomNavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: colors.white,
        borderTopColor: colors.line,
        borderTopWidth: 1,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 10,
      }}
    >
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.route);
        const color = active ? colors.primary.dark : colors.faint;
        return (
          <Pressable
            key={tab.route}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => router.replace(tab.route)}
            style={{
              flex: 1,
              alignItems: "center",
              gap: 3,
              paddingVertical: 4,
            }}
          >
            <Feather name={tab.icon} size={22} color={color} />
            <AppText
              weight={active ? "bold" : "regular"}
              style={{ color, fontSize: 12 }}
            >
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
