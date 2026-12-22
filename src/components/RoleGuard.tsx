import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import type { Role } from "../lib/auth";
import { useSession } from "../lib/session";

export function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const { me, isLoading } = useSession();

  if (isLoading) return null;
  if (me?.role !== role || !me.email_verified) return <Redirect href="/" />;
  return <>{children}</>;
}
