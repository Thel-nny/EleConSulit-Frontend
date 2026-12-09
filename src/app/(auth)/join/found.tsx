import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { PulseBolt } from "../../../components/ui/EnergyHeader";
import { IconTile } from "../../../components/ui/IconTile";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { StepProgress } from "../../../components/ui/StepProgress";
import { ApiError } from "../../../lib/api";
import { colors } from "../../../lib/colors";
import { errorMessage } from "../../../lib/forms";
import { formatJoinCode, parseJoinCode } from "../../../lib/joinCode";
import { useRoomPreview } from "../../../lib/roomPreview";

/** Asks the backend which room the code belongs to, before sign-up. */
export default function RoomFound() {
  const params = useLocalSearchParams<{ code?: string }>();
  const code = params.code ? parseJoinCode(params.code) : null;

  const room = useRoomPreview(code);

  if (!code) return <Redirect href="/join" />; // opened without a valid code

  if (room.isPending) {
    return (
      <Screen back backTo="/join" hero={{ eyebrow: "Connect your room", title: "Checking code…" }}>
        <View className="flex-1 items-center justify-center gap-4 py-10">
          <ActivityIndicator color={colors.primary.DEFAULT} size="large" />
          <AppText className="text-base text-muted">Looking up room {formatJoinCode(code)}…</AppText>
        </View>
      </Screen>
    );
  }

  if (room.isError) {
    const notFound = room.error instanceof ApiError && room.error.status === 404;
    return (
      <Screen
        back
        backTo="/join"
        hero={{ eyebrow: "Connect your room", title: notFound ? "Room not found" : "Couldn't check" }}
        footer={
          <>
            {notFound ? null : <Button title="Try again" onPress={() => void room.refetch()} />}
            <Button
              title="Use a different code"
              variant={notFound ? "primary" : "outline"}
              onPress={() => router.replace("/join")}
            />
          </>
        }
      >
        <StepProgress step={1} total={2} />
        <Rise delay={100}>
          <View className="mt-8 items-center gap-4">
            <IconTile icon="alert-circle" tone="warm" size="lg" round />
            <AppText className="text-center text-[15px] leading-[22px] text-muted" accessibilityRole="alert">
              {notFound
                ? `No room uses the code ${formatJoinCode(code)}. Check it with your landlord: a sticker stops working when they replace it.`
                : errorMessage(room.error)}
            </AppText>
          </View>
        </Rise>
      </Screen>
    );
  }

  return (
    <Screen
      back
      backTo="/join"
      hero={{ eyebrow: "Connection found", title: "Room found" }}
      footer={
        <Button
          title="Continue to sign up"
          onPress={() => router.push({ pathname: "/join/create-account", params: { code } })}
        />
      }
    >
      <StepProgress step={1} total={2} />
      <View className="mt-10 items-center gap-4">
        <Animated.View entering={ZoomIn.springify().delay(150)}>
          <View className="items-center justify-center rounded-full bg-lime-soft p-4">
            <IconTile icon="check" tone="solid" size="lg" round />
          </View>
        </Animated.View>
        <Rise delay={300}>
          <View className="items-center gap-2">
            <AppText weight="extrabold" className="text-center text-2xl text-ink">
              {room.data.room_name}
            </AppText>
            <AppText className="text-center text-[15px] leading-[22px] text-muted">
              at {room.data.property_name}
            </AppText>
          </View>
        </Rise>
        <Rise delay={420}>
          <View className="mt-2 flex-row items-center gap-3 rounded-full bg-white px-4 py-2">
            <PulseBolt />
            <AppText weight="semibold" className="text-sm text-body">
              Submeter ready to connect
            </AppText>
          </View>
        </Rise>
      </View>
    </Screen>
  );
}
