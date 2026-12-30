import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { useRef, useState } from "react";
import { Button, Linking, StyleSheet, Text, View } from "react-native";

/**
 * Scans a device pairing QR code. Scanning only READS the code; it never pairs.
 * The code will be sent to POST /v1/device-pairings, and the backend decides.
 * The QR must hold a short-lived claim reference + device ID, never Wi-Fi
 * passwords or device secrets.
 */
export default function PairDevice() {
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState<string | null>(null);
  // The camera fires many callbacks per second; the ref blocks duplicates
  // before React has re-rendered with the new state.
  const locked = useRef(false);

  function handleScan({ data }: BarcodeScanningResult) {
    if (locked.current) return;
    locked.current = true;
    setCode(data);
  }

  function scanAgain() {
    locked.current = false;
    setCode(null);
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text>Checking camera permission…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>The camera is needed to scan the device&apos;s pairing code.</Text>
        {permission.canAskAgain ? (
          <Button title="Allow camera" onPress={() => void requestPermission()} />
        ) : (
          <Button title="Open settings" onPress={() => void Linking.openSettings()} />
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={code ? undefined : handleScan}
      />
      <View style={styles.panel}>
        <Text style={styles.text}>
          {code
            ? "Code scanned. Pairing will be confirmed by the server (not built yet)."
            : "Point the camera at the QR code on the EleConSulit device."}
        </Text>
        {code && <Button title="Scan again" onPress={scanAgain} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 1 },
  panel: { padding: 16, gap: 12 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  text: { textAlign: "center" },
});
