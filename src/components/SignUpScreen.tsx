import { router } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { View, type TextInputInstance } from "react-native";
import { ApiError } from "../lib/api";
import { checkSignUp, errorMessage, type SignUpErrors } from "../lib/forms";
import { normalizeMobile } from "../lib/phone";
import type { SignUpForm } from "../lib/session";
import { AppText } from "./ui/AppText";
import { Button } from "./ui/Button";
import { Checkbox } from "./ui/Checkbox";
import { Screen } from "./ui/Screen";
import { TextField } from "./ui/TextField";

type Props = {
  dome: { title: string; subtitle?: string };
  intro?: ReactNode;
  backTo?: "/welcome" | "/join";
  onSubmit: (form: SignUpForm) => Promise<void>;
};

export function SignUpScreen({ dome, intro, backTo, onSubmit }: Props) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const lastNameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const mobileRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  async function submit() {
    if (busy) return;
    const found = checkSignUp({ firstName, lastName, email, mobile, password, agreed });
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await onSubmit({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password,
        accepted_terms: agreed,
        ...(mobile.trim() ? { mobile: normalizeMobile(mobile)! } : {}), // checkSignUp made sure it's valid
      });
      setPassword("");
      router.replace("/verify-email");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.detail?.includes("number")) {
        setErrors({ mobile: "This number is already used by another account." });
      } else if (e instanceof ApiError && e.status === 409) {
        setErrors({ email: "This email already has an account. Log in instead." });
      } else {
        setFormError(errorMessage(e));
      }
      setBusy(false);
    }
  }

  return (
    <Screen
      back
      backTo={backTo}
      dome={dome}
      footer={<Button title="Create account" onPress={() => void submit()} loading={busy} />}
    >
      {intro}

      <View className={`gap-5 ${intro ? "mt-2" : "mt-1"}`}>
        <View className="flex-row gap-4">
          <View className="flex-1">
            <TextField
              label="First name"
              placeholder="Juan"
              autoCapitalize="words"
              autoComplete="given-name"
              textContentType="givenName"
              returnKeyType="next"
              value={firstName}
              onChangeText={setFirstName}
              onSubmitEditing={() => lastNameRef.current?.focus()}
              error={errors.firstName}
            />
          </View>
          <View className="flex-1">
            <TextField
              ref={lastNameRef}
              label="Last name"
              placeholder="Dela Cruz"
              autoCapitalize="words"
              autoComplete="family-name"
              textContentType="familyName"
              returnKeyType="next"
              value={lastName}
              onChangeText={setLastName}
              onSubmitEditing={() => emailRef.current?.focus()}
              error={errors.lastName}
            />
          </View>
        </View>
        <TextField
          ref={emailRef}
          label="Email address"
          placeholder="juan@example.com"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={() => mobileRef.current?.focus()}
          error={errors.email}
        />
        <View className="gap-1.5">
          <TextField
            ref={mobileRef}
            label="Mobile number (optional)"
            placeholder="0917 123 4567"
            autoComplete="tel"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            returnKeyType="next"
            value={mobile}
            onChangeText={setMobile}
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={errors.mobile}
          />
          {errors.mobile ? null : (
            <AppText className="text-xs leading-4 text-faint">
              Philippine numbers only. Lets you reset your password by text; we&apos;ll send it a code.
            </AppText>
          )}
        </View>
        <TextField
          ref={passwordRef}
          label="Password"
          placeholder="At least 8 characters"
          secure
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={() => void submit()}
          error={errors.password}
        />

        <View className="gap-1">
          <Checkbox
            checked={agreed}
            onChange={setAgreed}
            accessibilityLabel="I agree to the Terms of Service and Privacy Policy"
          >
            <AppText className="text-sm leading-5 text-muted">
              I agree to the <AppText weight="semibold" className="text-sm text-primary">Terms of Service</AppText>{" "}
              and <AppText weight="semibold" className="text-sm text-primary">Privacy Policy</AppText>.
            </AppText>
          </Checkbox>
          {errors.terms ? (
            <AppText className="text-sm text-danger" accessibilityRole="alert">
              {errors.terms}
            </AppText>
          ) : null}
        </View>

        {formError ? (
          <AppText className="text-center text-sm text-danger" accessibilityRole="alert">
            {formError}
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}
