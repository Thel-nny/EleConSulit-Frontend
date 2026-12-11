import { Tabs } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";
import { tabScreenOptions } from "../../lib/tabs";

export default function LandlordLayout() {
  return (
    <RoleGuard role="LANDLORD">
      <Tabs screenOptions={tabScreenOptions}>
        <Tabs.Screen name="index" options={{ title: "Dashboard" }} />
        <Tabs.Screen name="requests" options={{ title: "Requests" }} />
        <Tabs.Screen name="pair-device" options={{ title: "Pair device" }} />
      </Tabs>
    </RoleGuard>
  );
}
