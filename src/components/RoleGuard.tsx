import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import type { Role } from "../lib/auth";
import { useSession } from "../lib/session";

/**
 * Wraps a role's layout. Anyone without that role, or whose email is not verified
 * yet, is sent back to "/" (which knows where they belong).
 * This only controls what the app SHOWS. The backend must still check the role
 * on every request (require_role in FastAPI).
 */
export function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const { me, isLoading } = useSession();

  if (isLoading) return null;
  if (me?.role !== role || !me.email_verified) return <Redirect href="/" />;
  return <>{children}</>;
}
