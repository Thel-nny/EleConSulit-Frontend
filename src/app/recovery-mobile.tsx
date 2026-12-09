import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { CodeInput } from "../components/ui/CodeInput";
import { IconTile } from "../components/ui/IconTile";
import { Rise } from "../components/ui/Rise";
import { Screen } from "../components/ui/Screen";
import { TextField } from "../components/ui/TextField";
import { ApiError } from "../lib/api";
import { errorMessage, RESEND_SECONDS } from "../lib/forms";
import { formatMobile, MOBILE_HINT, normalizeMobile } from "../lib/phone";
import { useCountdown } from "../lib/useCountdown";
import { useSession } from "../lib/session";

type Step = "view" | "number" | "code";

/**
 * Adds a mobile number for password recovery by SMS ("Forgot password?" -> Mobile).
 * Opened from the home screen, or by src/app/index.tsx right after sign-up when a
 * number was given there (me.mobile_pending): then it starts at the code step and
 * offers "Skip for now".
 * The number is saved only after the user enters the code texted to it, so reset codes
 * can only ever go to a phone the account holder really has.
 * In development the text is printed in the uvicorn terminal.
 */
export default function RecoveryMobile() {
  const { me, isLoading, addMobile, verifyMobile, removeMobile } = useSession();
  // Given at sign-up and not confirmed yet: ask for its code first.
  const [fromSignUp] = useState(!!me?.mobile_pending);
  const [step, setStep] = useState<Step>(me?.mobile_pending ? "code" : me?.mobile ? "view" : "number");
  const [typed, setTyped] = useState("");
  const [sentTo, setSentTo] = useState(me?.mobile_pending ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const { left: wait, restart } = useCountdown(0);

  if (isLoading) return null;
  if (!me) return <Redirect href="/" />;

  async function sendCode(number: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await addMobile(number);
      setSentTo(number);
      setCode("");
      setStep("code");
      restart(RESEND_SECONDS);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429 && e.retryAfter) restart(e.retryAfter);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitNumber() {
    if (busy) return;
    const number = normalizeMobile(typed);
    if (!number) {
      setError(MOBILE_HINT);
      return;
    }
    await sendCode(number);
  }

  async function submitCode(digits = code) {
    if (busy || digits.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      await verifyMobile(digits);
      setNotice(`Saved. You can now reset your password with ${formatMobile(sentTo)}.`);
      setStep("view");
    } catch (e) {
      setError(errorMessage(e));
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function skip() {
    setBusy(true);
    try {
      await removeMobile(); // cancels the pending code, so "/" stops sending the user here
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await removeMobile();
      setNotice("Removed. Password recovery now uses your email only.");
      setStep("number");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const footer =
    step === "number" ? (
      <Button title="Text me a code" icon="smartphone" onPress={() => void submitNumber()} loading={busy} />
    ) : step === "code" ? (
      <Button
        title="Save number"
        icon="check"
        onPress={() => void submitCode()}
        loading={busy}
        disabled={code.length !== 6}
      />
    ) : fromSignUp ? (
      <Button title="Continue" icon="arrow-right" onPress={() => router.replace("/")} />
    ) : (
      <Button
        title="Change number"
        variant="outline"
        icon="edit-2"
        onPress={() => {
          setNotice("");
          setStep("number");
        }}
      />
    );

  return (
    <Screen
      back={!fromSignUp}
      hero={{
        eyebrow: "Account recovery",
        title: "Recovery mobile",
        subtitle: "Get a password-reset code by text if you can't open your email.",
      }}
      footer={footer}
    >
      <Rise>
        <View className="flex-row items-center gap-4">
          <IconTile icon="smartphone" tone="energy" />
          <AppText className="flex-1 text-[15px] leading-[22px] text-muted">
            {step === "code" ? (
              <>
                We texted a 6-digit code to{" "}
                <AppText weight="bold" className="text-[15px] text-ink">
                  {formatMobile(sentTo)}
                </AppText>
                . It expires in 15 minutes.
              </>
            ) : me.mobile ? (
              <>
                Your recovery number is{" "}
                <AppText weight="bold" className="text-[15px] text-ink">
                  {formatMobile(me.mobile)}
                </AppText>
                .
              </>
            ) : (
              "No recovery number yet. Add one so you can reset your password by text."
            )}
          </AppText>
        </View>
      </Rise>

      <View className="mt-8 gap-4">
        {step === "number" ? (
          <Rise delay={100}>
            <TextField
              label="Mobile number"
              icon="smartphone"
              placeholder="0917 123 4567"
              autoComplete="tel"
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              returnKeyType="send"
              value={typed}
              onChangeText={(t) => {
                setTyped(t);
                setError("");
              }}
              onSubmitEditing={() => void submitNumber()}
              error={error}
            />
          </Rise>
        ) : null}

        {step === "code" ? (
          <Rise delay={100}>
            <View className="gap-3">
              <CodeInput
                value={code}
                onChange={(digits) => {
                  setCode(digits);
                  setError("");
                }}
                onComplete={(digits) => void submitCode(digits)}
                error={!!error}
              />
              {error ? (
                <AppText className="text-sm text-danger" accessibilityRole="alert">
                  {error}
                </AppText>
              ) : null}
              <View className="flex-row justify-between">
                {wait > 0 ? (
                  <AppText className="text-sm text-faint">Resend code in {wait}s</AppText>
                ) : (
                  <Pressable onPress={() => void sendCode(sentTo)} accessibilityRole="button" hitSlop={8}>
                    <AppText weight="bold" className="text-sm text-primary underline">
                      Resend code
                    </AppText>
                  </Pressable>
                )}
                <Pressable onPress={() => setStep("number")} accessibilityRole="button" hitSlop={8}>
                  <AppText weight="bold" className="text-sm text-primary">
                    Use another number
                  </AppText>
                </Pressable>
              </View>
              {fromSignUp ? (
                <Pressable
                  onPress={() => void skip()}
                  accessibilityRole="button"
                  hitSlop={8}
                  disabled={busy}
                  className="mt-2 self-center"
                >
                  <AppText weight="bold" className="text-sm text-muted">
                    Skip for now (add it later from Home)
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          </Rise>
        ) : null}

        {step === "view" && error ? (
          <AppText className="text-sm text-danger" accessibilityRole="alert">
            {error}
          </AppText>
        ) : null}

        {notice ? (
          <AppText className="text-sm text-primary" accessibilityLiveRegion="polite">
            {notice}
          </AppText>
        ) : null}

        {step === "view" && me.mobile ? (
          <Pressable onPress={() => void remove()} accessibilityRole="button" hitSlop={8} disabled={busy}>
            <AppText weight="bold" className="text-sm text-danger">
              Remove this number
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}
