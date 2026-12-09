import { ApiError } from "./api";

export const OFFLINE_MESSAGE = "Can't reach EleConSulit. Check your connection and try again.";

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
    if (e.detail) return e.detail; 
    if (e.status === 429) return "Too many tries. Please wait a moment and try again.";
    return "That didn't work. Please check your details and try again.";
  }
  return OFFLINE_MESSAGE; 
}

export function splitFullName(fullName: string): { first: string; last: string } | null {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return null;
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

export function isEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 72; 

export type SignUpErrors = Partial<Record<"name" | "email" | "password" | "terms", string>>;

export function checkSignUp(form: {
  fullName: string;
  email: string;
  password: string;
  agreed: boolean;
}): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!splitFullName(form.fullName)) errors.name = "Enter your first and last name.";
  if (!isEmail(form.email)) errors.email = "Enter a valid email address.";
  if (form.password.length < MIN_PASSWORD) {
    errors.password = `Use at least ${MIN_PASSWORD} characters.`;
  } else if (form.password.length > MAX_PASSWORD) {
    errors.password = `Use ${MAX_PASSWORD} characters or fewer.`;
  }
  if (!form.agreed) errors.terms = "Please accept the Terms of Service and Privacy Policy.";
  return errors;
}
