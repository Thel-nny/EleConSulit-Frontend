import { Tabs } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";
import { tabScreenOptions } from "../../lib/tabs";

export default function TenantLayout() {
  return (
    <RoleGuard role="TENANT">
      <Tabs screenOptions={tabScreenOptions}>
        <Tabs.Screen name="index" options={{ title: "Home", headerShown: false }} />
      </Tabs>
    </RoleGuard>
  );
}
