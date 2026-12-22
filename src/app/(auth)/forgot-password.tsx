import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { TextField } from "../../components/ui/TextField";
import { errorMessage, isEmail } from "../../lib/forms";
import { MOBILE_HINT, normalizeMobile } from "../../lib/phone";
import { useSession } from "../../lib/session";

type Method = "email" | "mobile";

/**
 * Step 1 of a password reset: the registered email, or the recovery mobile number
 * (added from the home screen). The backend sends a 6-digit code there.
 * POST /v1/auth/forgot-password always succeeds, even when no account has that email
 * or number, so the next screen can't reveal who is registered either.
 */
export default function ForgotPassword() {
  const { requestPasswordReset } = useSession();
  const params = useLocalSearchParams<{ email?: string }>();
  const [method, setMethod] = useState<Method>("email");
  const [email, setEmail] = useState(params.email ?? "");
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    const number = normalizeMobile(mobile);
    if (method === "email" && !isEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (method === "mobile" && !number) {
      setError(MOBILE_HINT);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (method === "email") {
        await requestPasswordReset({ email });
        router.push({ pathname: "/reset-password", params: { email: email.trim() } });
      } else if (number) {
        await requestPasswordReset({ mobile: number });
        router.push({ pathname: "/reset-password", params: { mobile: number } });
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function choose(next: Method) {
    setMethod(next);
    setError("");
  }

  return (
    <Screen
      back
      hero={{
        eyebrow: "Locked out?",
        title: "Forgot password",
        subtitle: "We'll send you a 6-digit code to set a new one.",
      }}
      footer={
        <Button
          title="Send code"
          icon={method === "email" ? "mail" : "smartphone"}
          onPress={() => void submit()}
          loading={busy}
        />
      }
    >
      <Rise>
        <View className="flex-row rounded-field bg-tile p-1" accessibilityRole="tablist">
          <MethodTab label="Email" active={method === "email"} onPress={() => choose("email")} />
          <MethodTab label="Mobile number" active={method === "mobile"} onPress={() => choose("mobile")} />
        </View>
      </Rise>

      <View className="mt-8">
        <Rise delay={100}>
          {method === "email" ? (
            <TextField
              key="email"
              label="Email address"
              icon="mail"
              placeholder="juan@example.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="send"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setError("");
              }}
              onSubmitEditing={() => void submit()}
              error={error}
            />
          ) : (
            <TextField
              key="mobile"
              label="Recovery mobile number"
              icon="smartphone"
              placeholder="0917 123 4567"
              autoComplete="tel"
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              returnKeyType="send"
              value={mobile}
              onChangeText={(t) => {
                setMobile(t);
                setError("");
              }}
              onSubmitEditing={() => void submit()}
              error={error}
            />
          )}
        </Rise>
        <Rise delay={160}>
          <AppText className="mt-4 text-sm leading-5 text-muted">
            {method === "email"
              ? "Use the email you signed up with."
              : "Only works if you added this number in the app before. Otherwise, use your email."}
          </AppText>
        </Rise>
      </View>
    </Screen>
  );
}

function MethodTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      className={`flex-1 items-center rounded-[10px] py-2.5 ${active ? "bg-white" : ""}`}
    >
      <AppText weight="bold" className={`text-sm ${active ? "text-primary" : "text-muted"}`}>
        {label}
      </AppText>
    </Pressable>
  );
}
