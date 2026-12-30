import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, View, type TextInputInstance } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { CodeInput } from "../../components/ui/CodeInput";
import { IconTile } from "../../components/ui/IconTile";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { TextField } from "../../components/ui/TextField";
import { errorMessage, isEmail, MIN_PASSWORD, RESEND_SECONDS } from "../../lib/forms";
import { formatMobile, normalizeMobile } from "../../lib/phone";
import { useCountdown } from "../../lib/useCountdown";
import { useSession, type RecoveryContact } from "../../lib/session";

/**
 * Step 2 of a password reset: the code (emailed or texted) + a new password.
 * On success the backend signs the account out on every other device and signs the
 * user in here, so this goes straight to "/" (their home).
 */
export default function ResetPassword() {
  const { resetPassword, requestPasswordReset } = useSession();
  const params = useLocalSearchParams<{ email?: string; mobile?: string }>();
  const email = params.email?.trim() ?? "";
  const mobile = params.mobile ? normalizeMobile(params.mobile) : null;
  const contact: RecoveryContact | null = mobile ? { mobile } : isEmail(email) ? { email } : null;

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [codeError, setCodeError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  // A code was just sent by the previous screen.
  const { left: wait, restart } = useCountdown(RESEND_SECONDS);
  const passwordRef = useRef<TextInputInstance>(null);

  if (!contact) return <Redirect href="/forgot-password" />;
  const target: RecoveryContact = contact; // non-null from here on, also inside submit/resend
  const sentTo = "mobile" in target ? formatMobile(target.mobile) : target.email;

  async function submit() {
    if (busy) return;
    const badCode = code.length !== 6;
    const badPassword = password.length < MIN_PASSWORD;
    setCodeError(badCode ? "Enter the 6-digit code from the email." : "");
    setPasswordError(badPassword ? `Use at least ${MIN_PASSWORD} characters.` : "");
    setNotice("");
    if (badCode || badPassword) return;

    setBusy(true);
    try {
      await resetPassword(target, code, password);
      setPassword("");
      router.replace("/");
    } catch (e) {
      // The backend gives one message for every bad code, so it can't reveal
      // whether this email has an account.
      setCodeError(errorMessage(e));
      setCode("");
      setBusy(false);
    }
  }

  async function resend() {
    setCodeError("");
    try {
      await requestPasswordReset(target);
      setNotice(`If ${"mobile" in target ? "that number" : "that email"} has an account, a new code is on its way.`);
      restart(RESEND_SECONDS);
    } catch (e) {
      setCodeError(errorMessage(e));
    }
  }

  return (
    <Screen
      back
      hero={{ eyebrow: "Reset password", title: "mobile" in contact ? "Check your messages" : "Check your inbox" }}
      footer={
        <Button title="Save new password" icon="lock" onPress={() => void submit()} loading={busy} />
      }
    >
      <Rise>
        <View className="flex-row items-center gap-4">
          <IconTile icon={"mobile" in contact ? "smartphone" : "mail"} tone="energy" />
          <AppText className="flex-1 text-[15px] leading-[22px] text-muted">
            If{" "}
            <AppText weight="bold" className="text-[15px] text-ink">
              {sentTo}
            </AppText>{" "}
            {"mobile" in contact ? "is your recovery number, we texted it" : "has an account, we sent it"} a
            6-digit code. It expires in 15 minutes.
          </AppText>
        </View>
      </Rise>

      <View className="mt-8 gap-6">
        <Rise delay={100}>
          <View className="gap-3">
            <AppText weight="bold" className="text-xs uppercase tracking-wider text-muted">
              {"mobile" in contact ? "Code from the text message" : "Code from the email"}
            </AppText>
            <CodeInput
              value={code}
              onChange={(digits) => {
                setCode(digits);
                setCodeError("");
              }}
              onComplete={() => passwordRef.current?.focus()}
              error={!!codeError}
            />
            {codeError ? (
              <AppText className="text-sm text-danger" accessibilityRole="alert">
                {codeError}
              </AppText>
            ) : null}
            {notice ? (
              <AppText className="text-sm text-primary" accessibilityLiveRegion="polite">
                {notice}
              </AppText>
            ) : null}
            <View className="flex-row">
              {wait > 0 ? (
                <AppText className="text-sm text-faint">Resend code in {wait}s</AppText>
              ) : (
                <Pressable onPress={() => void resend()} accessibilityRole="button" hitSlop={8}>
                  <AppText weight="bold" className="text-sm text-primary underline">
                    Resend code
                  </AppText>
                </Pressable>
              )}
            </View>
          </View>
        </Rise>

        <Rise delay={180}>
          <TextField
            ref={passwordRef}
            label="New password"
            icon="lock"
            placeholder={`At least ${MIN_PASSWORD} characters`}
            secure
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setPasswordError("");
            }}
            onSubmitEditing={() => void submit()}
            error={passwordError}
          />
        </Rise>

        <Rise delay={240}>
          <AppText className="text-sm leading-5 text-muted">
            Saving signs you out on every other phone, in case someone else had your password.
          </AppText>
        </Rise>
      </View>
    </Screen>
  );
}
