import { router } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { View, type TextInputInstance } from "react-native";
import { ApiError } from "../lib/api";
import { checkSignUp, errorMessage, splitFullName, type SignUpErrors } from "../lib/forms";
import { normalizeMobile } from "../lib/phone";
import type { SignUpForm } from "../lib/session";
import { AppText } from "./ui/AppText";
import { Button } from "./ui/Button";
import { Checkbox } from "./ui/Checkbox";
import type { HeroProps } from "./ui/EnergyHeader";
import { Rise } from "./ui/Rise";
import { Screen } from "./ui/Screen";
import { TextField } from "./ui/TextField";

type Props = {
  /** The green header's text. Differs for tenant and landlord. */
  hero: HeroProps;
  /** Shown above the fields, e.g. the tenant's step battery. */
  intro?: ReactNode;
  backTo?: "/welcome" | "/join";
  /** Sends the form to the backend. Throws ApiError on failure. */
  onSubmit: (form: SignUpForm) => Promise<void>;
};

/**
 * The "Create your account" form, shared by tenants (after the room is found) and
 * landlords. On success it goes to "/", and src/app/index.tsx sends the new
 * (unverified) user to /verify-email.
 */
export function SignUpScreen({ hero, intro, backTo, onSubmit }: Props) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const emailRef = useRef<TextInputInstance>(null);
  const mobileRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  async function submit() {
    if (busy) return;
    const found = checkSignUp({ fullName, email, mobile, password, agreed });
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length > 0) return;

    const name = splitFullName(fullName)!; // checkSignUp made sure it splits
    setBusy(true);
    try {
      await onSubmit({
        first_name: name.first,
        last_name: name.last,
        email: email.trim(),
        password,
        accepted_terms: agreed,
        ...(mobile.trim() ? { mobile: normalizeMobile(mobile)! } : {}), // checkSignUp made sure it's valid
      });
      setPassword("");
      router.replace("/");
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
      hero={hero}
      footer={<Button title="Create account" onPress={() => void submit()} loading={busy} />}
    >
      <Rise>
        {intro}
        <AppText weight="extrabold" className={`text-center text-2xl text-primary ${intro ? "mt-5" : ""}`}>
          Hey, welcome!
        </AppText>
      </Rise>

      <View className="mt-6 gap-6">
        <TextField
          label="Full name"
          icon="user"
          placeholder="Juan Dela Cruz"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          value={fullName}
          onChangeText={setFullName}
          onSubmitEditing={() => emailRef.current?.focus()}
          error={errors.name}
        />
        <TextField
          ref={emailRef}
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
          onSubmitEditing={() => mobileRef.current?.focus()}
          error={errors.email}
        />
        <View className="gap-1.5">
          <TextField
            ref={mobileRef}
            label="Mobile number (optional)"
            icon="smartphone"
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
          icon="lock"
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
