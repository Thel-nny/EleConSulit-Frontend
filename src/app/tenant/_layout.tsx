import { Tabs } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";

export default function TenantLayout() {
  return (
    <RoleGuard role="TENANT">
      <Tabs>
        <Tabs.Screen name="index" options={{ title: "Home" }} />
      </Tabs>
    </RoleGuard>
  );
}
