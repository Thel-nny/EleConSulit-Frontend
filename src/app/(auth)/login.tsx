import { router } from "expo-router";
import { useState } from "react";
import { Button, StyleSheet, Text, TextInput, View } from "react-native";
import { ApiError } from "../../lib/api";
import { useSession } from "../../lib/session";

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await signIn(email, password);
      setPassword("");
      router.replace("/"); // index.tsx sends the user to their role's root
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 401
          ? "Incorrect email or password."
          : "Can't reach EleConSulit. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>EleConSulit</Text>
      <TextInput
        style={styles.input}
        accessibilityLabel="Email"
        placeholder="Email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        accessibilityLabel="Password"
        placeholder="Password"
        autoComplete="password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={() => void submit()}
      />
      <Button
        title={busy ? "Signing in…" : "Sign in"}
        disabled={busy || !email || !password}
        onPress={() => void submit()}
      />
      <Text style={styles.error} accessibilityRole="alert">
        {error}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", gap: 12, padding: 24 },
  title: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 16 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12 },
  error: { color: "#b00020", textAlign: "center", minHeight: 20 },
});
