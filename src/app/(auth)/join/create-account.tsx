import { Redirect, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { StepProgress } from "../../../components/ui/StepProgress";
import { colors } from "../../../lib/colors";
import { parseJoinCode } from "../../../lib/joinCode";
import { useRoomPreview } from "../../../lib/roomPreview";

export default function TenantCreateAccount() {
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
    <Screen
      back
      backTo="/join"
      hero={{
        eyebrow: "Room connected",
        title: "Sign Up",
        subtitle: `${room.data.room_name} at ${room.data.property_name}.`,
      }}
    >
      <Rise>
        <StepProgress step={2} total={2} />
        <AppText className="mt-6 text-center text-[15px] leading-[22px] text-muted">
          Next, add your name, email, and password to start tracking this room&apos;s power use.
        </AppText>
      </Rise>
    </Screen>
  );
}
