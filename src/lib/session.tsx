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
  /** Re-checks the saved token against GET /v1/me. */
  reload: () => Promise<void>;
  /** Throws ApiError(401) for wrong credentials. */
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [me, setMe] = useState<Me | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    await clearToken();
    queryClient.clear(); // drop cached private data (bills, readings) of this user
    setMe(null);
    setError(null);
  }, [queryClient]);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (!(await getToken())) {
        setMe(null);
        return;
      }
      const value = await api<unknown>("/v1/me");
      if (!isMe(value)) throw new Error("Unexpected response from the server.");
      setMe(value);
    } catch (e) {
      setMe(null);
      queryClient.clear();
      if (e instanceof ApiError && e.status === 401) {
        await clearToken(); // expired or revoked token: go to login
      } else {
        setError("Can't reach EleConSulit. Check your connection and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [queryClient]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const data = await api<{ access_token?: string }>("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!data.access_token) throw new Error("Missing token in login response.");
      await saveToken(data.access_token);
      await reload();
    },
    [reload],
  );

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    void reload();
    return () => setUnauthorizedHandler(undefined);
  }, [reload, signOut]);

  return (
    <SessionContext.Provider value={{ me, isLoading, error, reload, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
