import { Feather } from "@expo/vector-icons";
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { IconTile } from "../../../components/ui/IconTile";
import { Screen } from "../../../components/ui/Screen";
import { colors } from "../../../lib/colors";
import { parseJoinCode } from "../../../lib/joinCode";

/**
 * Scans the room's QR sticker. Scanning only READS the code: the next screen asks
 * the backend whether the room exists. Needs a real phone (no camera in simulators)
 * and a development build.
 */
export default function ScanRoomQr() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [notOurs, setNotOurs] = useState(false);
  // The camera can fail to start even with permission (in use by another app, no camera).
  const [cameraFailed, setCameraFailed] = useState(false);
  // The camera fires many callbacks per second; the ref blocks repeats before
  // React has re-rendered.
  const locked = useRef(false);
  const unlockTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(unlockTimer.current), []);

  function handleScan({ data }: BarcodeScanningResult) {
    if (locked.current) return;
    locked.current = true;

    const code = parseJoinCode(data);
    if (code) {
      router.replace({ pathname: "/join/found", params: { code } });
      return;
    }
    // Some other QR (a menu, a URL): say so, and look again after a moment.
    setNotOurs(true);
    unlockTimer.current = setTimeout(() => {
      locked.current = false;
      setNotOurs(false);
    }, 2000);
  }

  if (!permission) return <Screen back backTo="/join">{null}</Screen>; // still checking

  if (!permission.granted) {
    return (
      <Screen
        back
        backTo="/join"
        footer={
          <>
            {permission.canAskAgain ? (
              <Button title="Allow camera" onPress={() => void requestPermission()} />
            ) : (
              <Button title="Open settings" onPress={() => void Linking.openSettings()} />
            )}
            <EnterCodeInstead />
          </>
        }
      >
        <View className="mt-8 gap-3">
          <IconTile icon="camera-off" tone="neutral" />
          <AppText weight="extrabold" className="text-[28px] leading-[34px] text-ink">
            Camera needed
          </AppText>
          <AppText className="text-[15px] leading-[22px] text-muted">
            EleConSulit uses the camera only to read the QR code on your room&apos;s submeter. You
            can type the room code instead: it&apos;s printed under the QR.
          </AppText>
        </View>
      </Screen>
    );
  }

  if (cameraFailed) {
    return (
      <Screen back backTo="/join" footer={<EnterCodeInstead variant="primary" />}>
        <View className="mt-8 gap-3">
          <IconTile icon="camera-off" tone="neutral" />
          <AppText weight="extrabold" className="text-[28px] leading-[34px] text-ink">
            Camera unavailable
          </AppText>
          <AppText className="text-[15px] leading-[22px] text-muted">
            The camera couldn&apos;t start. Type the room code printed under the QR instead.
          </AppText>
        </View>
      </Screen>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={handleScan}
        onMountError={() => setCameraFailed(true)}
      />

      {/* Overlay: back button, frame, hint. pointerEvents lets taps reach the button only. */}
      <View className="absolute inset-0 items-center justify-center" pointerEvents="box-none">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="absolute left-6 h-11 w-11 items-center justify-center rounded-full bg-white active:bg-surface"
          style={{ top: insets.top + 12 }}
        >
          <Feather name="arrow-left" size={20} color={colors.ink} />
        </Pressable>

        <View className="h-64 w-64 rounded-3xl border-4 border-white/90" pointerEvents="none" />

        <View
          className="absolute left-6 right-6 gap-3 rounded-card bg-black/60 p-4"
          style={{ bottom: insets.bottom + 32 }}
        >
          <AppText weight="semibold" className="text-center text-base text-white" accessibilityLiveRegion="polite">
            {notOurs
              ? "That QR isn't an EleConSulit room code."
              : "Point the camera at the QR code on your room's submeter."}
          </AppText>
          <Pressable
            onPress={() => router.replace("/join/enter-code")}
            accessibilityRole="button"
            hitSlop={8}
            className="self-center"
          >
            <AppText weight="bold" className="text-sm text-energy underline">
              Enter room code instead
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** Manual entry, always one tap away when scanning can't be used. */
function EnterCodeInstead({ variant = "outline" }: { variant?: "primary" | "outline" }) {
  return (
    <Button
      title="Enter room code instead"
      variant={variant}
      icon="hash"
      onPress={() => router.replace("/join/enter-code")}
    />
  );
}
