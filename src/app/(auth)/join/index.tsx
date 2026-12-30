import { Redirect, router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { OrDivider } from "../../../components/ui/OrDivider";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { StepCable } from "../../../components/ui/StepCable";
import { SubmeterModel } from "../../../components/ui/SubmeterModel";
import { colors } from "../../../lib/colors";
import { parseJoinCode } from "../../../lib/joinCode";


export default function ConnectRoom() {
  const params = useLocalSearchParams<{ code?: string }>();
  const fromLink = params.code ? parseJoinCode(params.code) : null;
  if (fromLink) return <Redirect href={{ pathname: "/join/found", params: { code: fromLink } }} />;

  return (
    <Screen
      back
      hero={{ title: "Connect your room", subtitle: "Link your account to the submeter in your room." }}
    >
      <View className="-mx-6">
        <StepCable step={1} />
      </View>

      <Rise delay={120}>
        <View
          className="mt-4 gap-3.5 rounded-[26px] border border-line bg-white p-[18px]"
          style={{
            shadowColor: colors.primary.dark,
            shadowOpacity: 0.08,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 10 },
            elevation: 3,
          }}
        >
          <View className="flex-row items-center gap-3.5">
            <View className="h-[120px] w-[92px] items-center justify-center overflow-hidden rounded-2xl bg-glow">
              <SubmeterModel width={74} />
            </View>
            <View className="flex-1 gap-1.5">
              <AppText weight="extrabold" className="text-lg leading-[23px] text-ink">
                Find the QR sticker on your submeter
              </AppText>
              <AppText className="text-[13px] leading-[18px] text-muted">
                It&apos;s on the front cover, next to the room number.
              </AppText>
            </View>
          </View>
          <Button title="Scan QR code" icon="maximize" onPress={() => router.push("/join/scan")} />
          <OrDivider />
          <Button title="Enter room code" variant="outline" icon="hash" onPress={() => router.push("/join/enter-code")} />
        </View>
      </Rise>
    </Screen>
  );
}
