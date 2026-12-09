import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { IconTile } from "../../../components/ui/IconTile";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { parseJoinCode } from "../../../lib/joinCode";
import { useRoomPreview } from "../../../lib/roomPreview";

export default function Registered() {
  const params = useLocalSearchParams<{ code?: string }>();
  const code = params.code ? parseJoinCode(params.code) : null;
  const room = useRoomPreview(code);
  const where = room.data ? `${room.data.room_name} at ${room.data.property_name}` : "your room";

  return (
    <Screen
      hero={{ eyebrow: "Account created", title: "You're registered" }}
      footer={<Button title="Continue" onPress={() => router.replace("/")} />}
    >
      <View className="mt-10 items-center gap-4">
        <Animated.View entering={ZoomIn.springify().delay(150)}>
          <View className="items-center justify-center rounded-full bg-lime-soft p-4">
            <IconTile icon="check" tone="solid" size="lg" round />
          </View>
        </Animated.View>
        <Rise delay={300}>
          <AppText
            className="text-center text-[15px] leading-[22px] text-muted"
            accessibilityLiveRegion="polite"
          >
            Your account is registered for{" "}
            <AppText weight="bold" className="text-[15px] text-ink">
              {where}
            </AppText>
            . Your landlord will confirm that you live there before your readings and bills appear.
          </AppText>
        </Rise>
      </View>
    </Screen>
  );
}
