import { ApiError } from "./api";
import { MOBILE_HINT, normalizeMobile } from "./phone";

/**
 * Checks for the sign-up forms, so users see a problem before tapping the button.
 * They mirror the backend (app/schemas/auth.py), which still checks everything again.
 */

export const OFFLINE_MESSAGE = "Can't reach EleConSulit. Check your connection and try again.";

/** Turns any error from api() into one sentence to show the user. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
    if (e.detail) return e.detail; // the backend's own message, e.g. "This code has expired…"
    return "That didn't work. Please check your details and try again.";
  }
  return OFFLINE_MESSAGE; // fetch failed: no connection, timeout, wrong API URL
}

/** Same light check as the backend; the emailed code proves the address is real. */
export function isEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}

export const MIN_PASSWORD = 8;

/** The backend's wait between emailed codes (RESEND_COOLDOWN in app/services/accounts.py). */
export const RESEND_SECONDS = 60;

export type SignUpErrors = Partial<Record<"firstName" | "lastName" | "email" | "mobile" | "password" | "terms", string>>;

/** Returns one message per field that is wrong; an empty object means the form is OK. */
export function checkSignUp(form: {
  firstName: string;
  lastName: string;
  email: string;
  /** Optional: empty is fine, anything else must be a Philippine mobile number. */
  mobile: string;
  password: string;
  agreed: boolean;
}): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!form.firstName.trim()) errors.firstName = "Enter your first name.";
  if (!form.lastName.trim()) errors.lastName = "Enter your last name.";
  if (!isEmail(form.email)) errors.email = "Enter a valid email address.";
  if (form.mobile.trim() && !normalizeMobile(form.mobile)) errors.mobile = MOBILE_HINT;
  if (form.password.length < MIN_PASSWORD) {
    errors.password = `Use at least ${MIN_PASSWORD} characters.`;
  }
  if (!form.agreed) errors.terms = "Please accept the Terms of Service and Privacy Policy.";
  return errors;
}
