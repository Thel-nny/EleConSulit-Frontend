import { Stack } from "expo-router";
import { RoleGuard } from "../../components/RoleGuard";

export default function AdminLayout() {
  return (
    <RoleGuard role="ADMIN">
      <Stack screenOptions={{ title: "Admin" }} />
    </RoleGuard>
  );
}
