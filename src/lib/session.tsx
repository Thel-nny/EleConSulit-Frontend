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
  me: Me | null;
  isLoading: boolean;
  error: string | null;
  signInNotice: string | null;
  reload: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  registerTenant: (form: TenantSignUp) => Promise<void>;
  signOut: () => Promise<void>;
};
export type SignUpForm = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  accepted_terms: boolean;
};

export type TenantSignUp = SignUpForm & { join_code: string };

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

  const loadMe = useCallback(
    async (token: string | null) => {
      try {
        if (!token) {
          setMe(null);
          return;
        }
        const value = await api<unknown>("/v1/me");
        if (!isMe(value)) {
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
    },
    [queryClient],
  );

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    await loadMe(await getToken());
  }, [loadMe]);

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

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut().then(() => setSignInNotice(SESSION_ENDED)));
    void getToken().then(loadMe);
    return () => setUnauthorizedHandler(undefined);
  }, [loadMe, signOut]);

  return (
    <SessionContext.Provider
      value={{ me, isLoading, error, signInNotice, reload, signIn, registerTenant, signOut }}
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
