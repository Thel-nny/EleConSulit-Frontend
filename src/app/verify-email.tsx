import { Redirect } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { CodeInput } from "../components/ui/CodeInput";
import { IconTile } from "../components/ui/IconTile";
import { Rise } from "../components/ui/Rise";
import { Screen } from "../components/ui/Screen";
import { ApiError } from "../lib/api";
import { errorMessage, RESEND_SECONDS } from "../lib/forms";
import { useCountdown } from "../lib/useCountdown";
import { useSession } from "../lib/session";

/**
 * Enter the 6-digit code emailed at sign-up. Outside the (auth) group because the
 * user is already signed in (has a token); the backend refuses every data endpoint
 * until this succeeds. In development the code is printed in the uvicorn terminal.
 */
export default function VerifyEmail() {
  const { me, isLoading, verifyEmail, resendCode, signOut } = useSession();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // A code was just sent at sign-up, so start with the cooldown running.
  const { left: wait, restart: setWait } = useCountdown(RESEND_SECONDS);

  if (isLoading) return null;
  if (!me || me.email_verified) return <Redirect href="/" />;

  async function submit(digits = code) {
    if (busy || digits.length !== 6) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      // Reloads /v1/me. me.email_verified becomes true, so the <Redirect> above
      // sends the user to "/" and index.tsx opens their role's home.
      await verifyEmail(digits);
    } catch (e) {
      setError(errorMessage(e)); // e.g. "That code is not right…" or "This code has expired…"
      setCode("");
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setNotice("");
    try {
      await resendCode();
      setNotice(`We sent a new code to ${me?.email}.`);
      setWait(RESEND_SECONDS);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        setWait(e.retryAfter ?? RESEND_SECONDS); // the server says how long is left
      } else {
        setError(errorMessage(e));
      }
    }
  }

  return (
    <Screen
      hero={{ eyebrow: "Verify your email", title: "Check your inbox" }}
      footer={
        <>
          <Button
            title="Verify email"
            onPress={() => void submit()}
            loading={busy}
            disabled={code.length !== 6}
          />
          <View className="flex-row justify-center">
            <AppText className="text-sm text-muted">Wrong email? </AppText>
            <Pressable onPress={() => void signOut()} accessibilityRole="button" hitSlop={8}>
              <AppText weight="bold" className="text-sm text-primary">
                Sign out and start over
              </AppText>
            </Pressable>
          </View>
        </>
      }
    >
      <Rise>
        <View className="flex-row items-center gap-4">
          <IconTile icon="mail" tone="energy" />
          <AppText className="flex-1 text-[15px] leading-[22px] text-muted">
            We sent a 6-digit code to{" "}
            <AppText weight="bold" className="text-[15px] text-ink">
              {me.email}
            </AppText>
            . It expires in 15 minutes.
          </AppText>
        </View>
      </Rise>

      <View className="mt-8 gap-4">
        <CodeInput
          value={code}
          onChange={(digits) => {
            setCode(digits);
            setError("");
          }}
          onComplete={(digits) => void submit(digits)}
          error={!!error}
        />

        {error ? (
          <AppText className="text-center text-sm text-danger" accessibilityRole="alert">
            {error}
          </AppText>
        ) : null}
        {notice ? (
          <AppText className="text-center text-sm text-primary" accessibilityLiveRegion="polite">
            {notice}
          </AppText>
        ) : null}

        <View className="flex-row justify-center">
          {wait > 0 ? (
            <AppText className="text-sm text-faint">Resend code in {wait}s</AppText>
          ) : (
            <Pressable onPress={() => void resend()} accessibilityRole="button" hitSlop={8}>
              <AppText weight="bold" className="text-sm text-primary">
                Resend code
              </AppText>
            </Pressable>
          )}
        </View>
      </View>
    </Screen>
  );
}
