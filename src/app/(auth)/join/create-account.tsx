import { Redirect, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { SignUpScreen } from "../../../components/SignUpScreen";
import { StepProgress } from "../../../components/ui/StepProgress";
import { colors } from "../../../lib/colors";
import { parseJoinCode } from "../../../lib/joinCode";
import { useRoomPreview } from "../../../lib/roomPreview";
import { useSession } from "../../../lib/session";

/**
 * Tenant step 2. POST /v1/auth/register-tenant with the room code: the backend makes
 * the account AND a join request the landlord must approve. Only the code travels
 * between screens in the URL; the password never leaves this screen's state.
 */
export default function TenantCreateAccount() {
  const { registerTenant } = useSession();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = params.code ? parseJoinCode(params.code) : null;
  // Only a verified room opens Step 2. Coming from "Room found" this is the cached
  // answer; opened any other way (e.g. a link) it is checked here first.
  const room = useRoomPreview(code);

  if (!code) return <Redirect href="/join" />;
  if (room.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color={colors.primary.DEFAULT} accessibilityLabel="Checking room code" />
      </View>
    );
  }
  // Not verified (wrong code, or the check failed): back to Step 1's result screen,
  // which explains why and offers "Use a different code".
  if (room.isError) return <Redirect href={{ pathname: "/join/found", params: { code } }} />;

  return (
    <SignUpScreen
      backTo="/join"
      onSubmit={(form) => registerTenant({ ...form, join_code: code })}
      hero={{
        eyebrow: "Room connected",
        title: "Sign Up",
        subtitle: `${room.data.room_name} at ${room.data.property_name}. Add your details to start tracking its power use.`,
      }}
      intro={<StepProgress step={2} total={2} />}
    />
  );
}
