import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "../../../components/ui/Button";
import { Rise } from "../../../components/ui/Rise";
import { Screen } from "../../../components/ui/Screen";
import { StepCable } from "../../../components/ui/StepCable";
import { TextField } from "../../../components/ui/TextField";
import { parseJoinCode } from "../../../lib/joinCode";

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
      <View className="-mx-6">
        <StepCable step={1} />
      </View>

      <View className="mt-4">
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
