import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";
import { colors } from "../../lib/colors";

export default function TenantLayout() {
  return (
    <RoleGuard role="TENANT">
      <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary.DEFAULT }}>
        <Tabs.Screen
          name="index"
          options={{ title: "Home", tabBarIcon: (props) => TabIcon("home", props) }}
        />
        <Tabs.Screen
          name="bills"
          options={{
            title: "Bills",
            headerShown: false,
            tabBarIcon: (props) => TabIcon("file-text", props),
          }}
        />
      </Tabs>
    </RoleGuard>
  );
}

/** Tab icon (tab bar color can be null; Feather needs a string). */
function TabIcon(name: "home" | "file-text", { color, size }: { color: unknown; size: number }) {
  return <Feather name={name} color={typeof color === "string" ? color : undefined} size={size} />;
}
