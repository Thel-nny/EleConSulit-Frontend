import { Tabs } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";

export default function LandlordLayout() {
  return (
    <RoleGuard role="LANDLORD">
      <Tabs>
        <Tabs.Screen name="index" options={{ title: "Dashboard" }} />
        <Tabs.Screen name="pair-device" options={{ title: "Pair device" }} />
      </Tabs>
    </RoleGuard>
  );
}
