import { Redirect, router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { OrDivider } from "../../../components/ui/OrDivider";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { StepProgress } from "../../../components/ui/StepProgress";
import { parseJoinCode } from "../../../lib/joinCode";

/**
 * Tenant step 1: find the room's submeter.
 *
 * The QR sticker holds eleconsulit://join?code=ABCD2345. When the PHONE's camera
 * scans it, the app opens right here with ?code=…, so that skips straight to the
 * "Room found" check. (The backend builds that link in app/services/joining.py.)
 */
export default function ConnectRoom() {
  const params = useLocalSearchParams<{ code?: string }>();
  const fromLink = params.code ? parseJoinCode(params.code) : null;
  if (fromLink) return <Redirect href={{ pathname: "/join/found", params: { code: fromLink } }} />;

  return (
    <Screen
      back
      hero={{
        eyebrow: "Connect your room",
        title: "Find your submeter",
        subtitle: "Scan the QR from your landlord or enter the code assigned to your room.",
      }}
      footer={
        <View className="gap-1 rounded-card border-l-4 border-energy bg-white p-4">
          <AppText weight="bold" className="text-sm text-ink">
            Why do we verify this?
          </AppText>
          <AppText className="text-sm leading-5 text-muted">
            It keeps meter readings and billing records connected to the correct property.
          </AppText>
        </View>
      }
    >
      <Rise>
        <StepProgress step={1} total={2} />
      </Rise>

      <View className="mt-8 gap-4">
        <Rise delay={120}>
          <Button title="Scan QR code" icon="maximize" onPress={() => router.push("/join/scan")} />
        </Rise>
        <Rise delay={200}>
          <OrDivider />
        </Rise>
        <Rise delay={280}>
          <Button
            title="Enter room code instead"
            variant="outline"
            icon="hash"
            onPress={() => router.push("/join/enter-code")}
          />
        </Rise>
      </View>
    </Screen>
  );
}
