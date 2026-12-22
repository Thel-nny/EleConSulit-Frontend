import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { RoleGuard } from "../../components/RoleGuard";
import { AppText } from "../../components/ui/AppText";
import { colors } from "../../lib/colors";
import { useSession } from "../../lib/session";
import { tabScreenOptions } from "../../lib/tabs";

/** Tenant tabs: Home, Billing, Messages, Profile. Notifications and Readings open from Home. */
export default function TenantLayout() {
  return (
    <RoleGuard role="TENANT">
      <Tabs
        screenOptions={{
          ...tabScreenOptions,
          tabBarLabelStyle: { ...tabScreenOptions.tabBarLabelStyle, fontSize: 12 },
          tabBarStyle: {
            ...tabScreenOptions.tabBarStyle,
            paddingTop: 8,
            shadowColor: colors.primary.dark,
            shadowOpacity: 0.08,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: -4 },
            elevation: 12,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: "Home", headerShown: false, tabBarIcon: (props) => TabIcon("home", props) }}
        />
        <Tabs.Screen
          name="bills"
          options={{ title: "Billing", headerShown: false, tabBarIcon: (props) => TabIcon("credit-card", props) }}
        />
        <Tabs.Screen
          name="messages"
          options={{ title: "Messages", headerShown: false, tabBarIcon: (props) => TabIcon("message-square", props) }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: "Profile", headerShown: false, tabBarIcon: ({ focused }) => <Avatar focused={focused} /> }}
        />
        <Tabs.Screen name="notifications" options={{ href: null, headerShown: false }} />
        <Tabs.Screen name="reading" options={{ href: null, headerShown: false }} />
      </Tabs>
    </RoleGuard>
  );
}

/** Tab icon (tab bar color can be null; Feather needs a string). */
function TabIcon(
  name: "home" | "credit-card" | "message-square",
  { color, size }: { color: unknown; size: number },
) {
  return <Feather name={name} color={typeof color === "string" ? color : undefined} size={size} />;
}

/** The Profile tab's icon: the tenant's first initial in a circle, ringed when selected. */
function Avatar({ focused }: { focused: boolean }) {
  const { me } = useSession();
  return (
    <View
      className={`h-7 w-7 items-center justify-center rounded-full border-2 bg-primary ${focused ? "border-accent" : "border-glow"}`}
    >
      <AppText weight="extrabold" className="text-[11px] text-white">
        {me?.display_name.trim().charAt(0).toUpperCase() || "?"}
      </AppText>
    </View>
  );
}
