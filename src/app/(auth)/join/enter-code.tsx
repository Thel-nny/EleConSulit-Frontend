import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "../../../components/ui/Button";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { StepProgress } from "../../../components/ui/StepProgress";
import { TextField } from "../../../components/ui/TextField";
import { parseJoinCode } from "../../../lib/joinCode";

/** Typing the code printed under the QR (e.g. ABCD-2345) instead of scanning. */
export default function EnterCode() {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  function next() {
    const code = parseJoinCode(text);
    if (!code) {
      setError("Room codes have 8 letters and numbers, like ABCD-2345.");
      return;
    }
    router.push({ pathname: "/join/found", params: { code } });
  }

  return (
    <Screen
      back
      backTo="/join"
      hero={{
        eyebrow: "Connect your room",
        title: "Enter room code",
        subtitle: "It's printed under the QR on your room's submeter, or your landlord can send it.",
      }}
      footer={<Button title="Find my room" onPress={next} disabled={!text.trim()} />}
    >
      <Rise>
        <StepProgress step={1} total={2} />
      </Rise>

      <View className="mt-8">
        <Rise delay={120}>
          <TextField
            label="Room code"
            icon="hash"
            placeholder="ABCD-2345"
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={12}
            returnKeyType="go"
            value={text}
            onChangeText={(t) => {
              setText(t);
              setError("");
            }}
            onSubmitEditing={next}
            error={error}
          />
        </Rise>
      </View>
    </Screen>
  );
}
