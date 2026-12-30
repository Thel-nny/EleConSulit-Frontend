import { Redirect, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { SignUpScreen } from "../../../components/SignUpScreen";
import { StepCable } from "../../../components/ui/StepCable";
import { colors } from "../../../lib/colors";
import { parseJoinCode } from "../../../lib/joinCode";
import { useRoomPreview } from "../../../lib/roomPreview";
import { useSession } from "../../../lib/session";


export default function TenantCreateAccount() {
  const { registerTenant } = useSession();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = params.code ? parseJoinCode(params.code) : null;
  const room = useRoomPreview(code);

  if (!code) return <Redirect href="/join" />;
  if (room.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color={colors.primary.DEFAULT} accessibilityLabel="Checking room code" />
      </View>
    );
  }
  if (room.isError) return <Redirect href={{ pathname: "/join/found", params: { code } }} />;

  return (
    <SignUpScreen
      backTo="/join"
      onSubmit={(form) => registerTenant({ ...form, join_code: code })}
      dome={{ title: "Welcome!", subtitle: `${room.data.room_name} · ${room.data.property_name}` }}
      intro={
        <View className="-mx-6">
          <StepCable step={2} size="sm" />
        </View>
      }
    />
  );
}
