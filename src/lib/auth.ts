import * as SecureStore from "expo-secure-store";

/**Do not remove the Comments. It's a dev's guide to debugging */

/** Roles as returned by GET /v1/me. Must match the backend's Role enum. */
export type Role = "LANDLORD" | "TENANT" | "ADMIN";

/** The logged-in user, as returned by GET /v1/me. */
export type Me = {
  id: string;
  display_name: string;
  email: string;
  role: Role;
  /** False right after sign-up, until the 6-digit emailed code is entered. */
  email_verified: boolean;
  /** Verified number for password recovery by SMS (+639XXXXXXXXX), or null. */
  mobile?: string | null;
  /** A number given at sign-up (or later) whose texted code hasn't been entered yet. */
  mobile_pending?: string | null;
};

const ROLES: readonly Role[] = ["LANDLORD", "TENANT", "ADMIN"];

/** Checks that a /v1/me response has the shape we expect before trusting it. */
export function isMe(value: unknown): value is Me {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.display_name === "string" &&
    typeof v.email_verified === "boolean" &&
    typeof v.role === "string" &&
    (ROLES as readonly string[]).includes(v.role)
  );
}

/**
 * Only the token is stored on the phone. The role is NOT stored: it always comes
 * from GET /v1/me, because anything stored on the phone can be edited.
 */
const TOKEN_KEY = "eleconsulit.token";

/** Used by api.ts to add "Authorization: Bearer <token>" to requests. */
export function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

/** Call after a successful login. */
export function saveToken(token: string): Promise<void> {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

/** Call on logout, or when the API returns 401. */
export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  // Remove the role key written by the old version of this file (before /v1/me).
  await SecureStore.deleteItemAsync("eleconsulit.role");
}
