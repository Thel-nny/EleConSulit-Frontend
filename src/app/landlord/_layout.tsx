import { Stack } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";
import { LandlordBottomNavBar } from "../../components/LandlordBottomNavBar";

export default function LandlordLayout() {
  return (
    <RoleGuard role="LANDLORD">
      <Stack screenOptions={{ headerShown: false }} />
      <LandlordBottomNavBar />
    </RoleGuard>
  );
}
