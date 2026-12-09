import { Link, router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, View, type TextInputInstance } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { TextField } from "../../components/ui/TextField";
import { ApiError } from "../../lib/api";
import { errorMessage } from "../../lib/forms";
import { useSession } from "../../lib/session";

/** Login for every role. Where the user lands is decided by src/app/index.tsx. */
export default function LoginScreen() {
  const { signIn, signInNotice } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const passwordRef = useRef<TextInputInstance>(null);

  async function submit() {
    if (busy || !email || !password) return;
    setBusy(true);
    setError("");
    try {
      await signIn(email, password);
      setPassword("");
      router.replace("/"); // index.tsx sends the user to /verify-email or their role's home
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 401 ? "Incorrect email or password." : errorMessage(e),
      );
      setBusy(false);
    }
  }

  return (
    <Screen
      back
      hero={{ title: "Sign In", eyebrow: "Your meter, your bill" }}
      footer={
        <>
          <Button title="Log in" onPress={() => void submit()} loading={busy} disabled={!email || !password} />
          <View className="flex-row justify-center">
            <AppText className="text-sm text-muted">Don&apos;t have an account? </AppText>
            <Link href="/welcome" replace accessibilityRole="link">
              <AppText weight="bold" className="text-sm text-primary underline">
                Sign up
              </AppText>
            </Link>
          </View>
        </>
      }
    >
      <Rise>
        <AppText weight="extrabold" className="text-center text-2xl text-primary">
          Welcome back!
        </AppText>
        <AppText className="mt-1 text-center text-[15px] text-muted">
          Log in to check today&apos;s readings and your bill.
        </AppText>
      </Rise>

      <View className="mt-8 gap-6">
        <Rise delay={100}>
          <TextField
            label="Email address"
            icon="mail"
            placeholder="juan@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            value={email}
            onChangeText={setEmail}
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
        </Rise>
        <Rise delay={180}>
          <TextField
            ref={passwordRef}
            label="Password"
            icon="lock"
            placeholder="Your password"
            secure
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void submit()}
          />
          <Pressable
            onPress={() =>
              router.push({ pathname: "/forgot-password", params: email.trim() ? { email: email.trim() } : {} })
            }
            accessibilityRole="link"
            hitSlop={8}
            className="mt-3 self-end"
          >
            <AppText weight="bold" className="text-sm text-primary">
              Forgot password?
            </AppText>
          </Pressable>
        </Rise>
        {/* Wrong password, too many attempts (429), or why the last session ended */}
        {error || signInNotice ? (
          <AppText className="text-center text-sm text-danger" accessibilityRole="alert">
            {error || signInNotice}
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}
