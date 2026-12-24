import { Stack } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";
import { LandlordBottomNavBar } from "../../components/LandlordBottomNavBar";

export default function LandlordLayout() {
  return (
    <RoleGuard role="LANDLORD">
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="requests" options={{ headerShown: true, title: "Notifications", headerBackButtonDisplayMode: "minimal" }} />
      </Stack>
      <LandlordBottomNavBar />
    </RoleGuard>
  );
}
