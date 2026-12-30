import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, ApiError, setUnauthorizedHandler } from "./api";
import { clearToken, getToken, isMe, saveToken, type Me } from "./auth";

type SessionContextValue = {
  /** The logged-in user from GET /v1/me, or null when signed out. */
  me: Me | null;
  isLoading: boolean;
  /** Set when the session could not be checked (e.g. no connection). Access is NOT granted. */
  error: string | null;
  /** Why the user was sent back to sign-in (session ended, account can't be opened). */
  signInNotice: string | null;
  /** Re-checks the saved token against GET /v1/me. */
  reload: () => Promise<void>;
  /** Throws ApiError(401) for wrong credentials. */
  signIn: (email: string, password: string) => Promise<void>;
  /** Tenant sign-up from a room's QR code. Throws ApiError 404 (bad code), 409 (email taken). */
  registerTenant: (form: TenantSignUp) => Promise<void>;
  /** Throws ApiError 409 if the email already has an account. */
  registerLandlord: (form: SignUpForm) => Promise<void>;
  /** Sends the 6-digit emailed code. Throws ApiError(400) with a message to show. */
  verifyEmail: (code: string) => Promise<void>;
  /** Emails a new code. Throws ApiError(429) if asked again within 60 seconds. */
  resendCode: () => Promise<void>;
  /**
   * "Forgot password?": sends a reset code to the registered email, or texts it to the
   * recovery mobile. Always succeeds, even when no account has that email or number.
   */
  requestPasswordReset: (contact: RecoveryContact) => Promise<void>;
  /** Sets a new password with the code and signs in. Throws ApiError(400) for a bad code. */
  resetPassword: (contact: RecoveryContact, code: string, newPassword: string) => Promise<void>;
  /** Texts a code to a number to use for recovery. Throws ApiError 409 (taken), 429 (too soon). */
  addMobile: (mobile: string) => Promise<void>;
  /** Enters the texted code; on success me.mobile is the new number. */
  verifyMobile: (code: string) => Promise<void>;
  /** Stops password recovery by SMS. */
  removeMobile: () => Promise<void>;
  signOut: () => Promise<void>;
};

export type SignUpForm = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  accepted_terms: boolean;
  /** Optional recovery mobile (+639XXXXXXXXX). It gets a texted code to confirm it. */
  mobile?: string;
};

export type TenantSignUp = SignUpForm & { join_code: string };

/** Where a password-reset code goes: the registered email, or the verified recovery mobile. */
export type RecoveryContact = { email: string } | { mobile: string };

function contactBody(contact: RecoveryContact) {
  return "email" in contact ? { email: contact.email.trim() } : { mobile: contact.mobile };
}

const SessionContext = createContext<SessionContextValue | null>(null);

const SESSION_ENDED = "Your session has ended. Please sign in again.";
const UNSUPPORTED_ACCOUNT =
  "This account can't be opened in the app. Please sign in with your tenant or landlord account.";

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [me, setMe] = useState<Me | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signInNotice, setSignInNotice] = useState<string | null>(null);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    await clearToken();
    queryClient.clear(); // drop cached private data (bills, readings) of this user
    setMe(null);
    setError(null);
    setSignInNotice(null);
  }, [queryClient]);

  /** Checks the saved token (read by the caller) against GET /v1/me. */
  const loadMe = useCallback(async (token: string | null) => {
    try {
      if (!token) {
        setMe(null);
        return;
      }
      const value = await api<unknown>("/v1/me");
      if (!isMe(value)) {
        // The server answered, but not with an account (role) this app can open.
        // Open no home: drop the token and send the user back to sign-in.
        await clearToken();
        setMe(null);
        queryClient.clear();
        setSignInNotice(UNSUPPORTED_ACCOUNT);
        return;
      }
      setMe(value);
      setSignInNotice(null);
    } catch (e) {
      setMe(null);
      queryClient.clear();
      if (e instanceof ApiError && e.status < 500) {
        // 401: expired or revoked token. Any other refusal: the account can't be confirmed.
        // Retrying won't help either way, so go back to sign-in.
        await clearToken();
        setSignInNotice(e.status === 401 ? SESSION_ENDED : UNSUPPORTED_ACCOUNT);
      } else if (e instanceof ApiError) {
        setError("EleConSulit couldn't open your account right now. Please try again.");
      } else {
        setError("Can't reach EleConSulit. Check your connection and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [queryClient]);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    await loadMe(await getToken());
  }, [loadMe]);

  /** Login and both sign-ups return a token: save it, then load the user from /v1/me. */
  const startSession = useCallback(
    async (path: string, body: object) => {
      const data = await api<{ access_token?: string }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!data.access_token) throw new Error("Missing token in response.");
      await saveToken(data.access_token);
      await reload();
    },
    [reload],
  );

  const signIn = useCallback(
    (email: string, password: string) =>
      startSession("/v1/auth/login", { email: email.trim(), password }),
    [startSession],
  );

  const registerTenant = useCallback(
    (form: TenantSignUp) => startSession("/v1/auth/register-tenant", form),
    [startSession],
  );

  const registerLandlord = useCallback(
    (form: SignUpForm) => startSession("/v1/auth/register-landlord", form),
    [startSession],
  );

  const verifyEmail = useCallback(
    async (code: string) => {
      await api<void>("/v1/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      await reload(); // me.email_verified becomes true
    },
    [reload],
  );

  const resendCode = useCallback(async () => {
    await api<void>("/v1/auth/resend-verification", { method: "POST" });
  }, []);

  const requestPasswordReset = useCallback(async (contact: RecoveryContact) => {
    await api<void>("/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(contactBody(contact)),
    });
  }, []);

  /** On success the backend signs out every other device and returns a fresh token. */
  const resetPassword = useCallback(
    (contact: RecoveryContact, code: string, newPassword: string) =>
      startSession("/v1/auth/reset-password", {
        ...contactBody(contact),
        code,
        new_password: newPassword,
      }),
    [startSession],
  );

  const addMobile = useCallback(async (mobile: string) => {
    await api<void>("/v1/me/mobile", { method: "POST", body: JSON.stringify({ mobile }) });
  }, []);

  const verifyMobile = useCallback(
    async (code: string) => {
      await api<void>("/v1/me/mobile/verify", { method: "POST", body: JSON.stringify({ code }) });
      await reload(); // me.mobile is now the new number
    },
    [reload],
  );

  const removeMobile = useCallback(async () => {
    await api<void>("/v1/me/mobile", { method: "DELETE" });
    await reload();
  }, [reload]);

  useEffect(() => {
    // A request was refused mid-session (token expired, password changed elsewhere).
    setUnauthorizedHandler(() => void signOut().then(() => setSignInNotice(SESSION_ENDED)));
    // First launch: is there a saved session? (isLoading already starts as true, and
    // state is only set in the .then callback, never synchronously in this effect.)
    void getToken().then(loadMe);
    return () => setUnauthorizedHandler(undefined);
  }, [loadMe, signOut]);

  return (
    <SessionContext.Provider
      value={{
        me,
        isLoading,
        error,
        signInNotice,
        reload,
        signIn,
        registerTenant,
        registerLandlord,
        verifyEmail,
        resendCode,
        requestPasswordReset,
        resetPassword,
        addMobile,
        verifyMobile,
        removeMobile,
        signOut,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
