import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AppText } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { colors } from "../lib/colors";
import { useSession } from "../lib/session";

/**
 * Shows nothing itself: the ONE place that decides where a user goes.
 *   signed out          -> /welcome
 *   session ended, or account can't be opened -> /login (with a notice)
 *   email not verified  -> /verify-email
 *   recovery mobile waiting for its texted code (given at sign-up) -> /recovery-mobile
 *   otherwise           -> their role's home
 * Screens go to "/" after login, sign-up and verification, and this sends them on.
 */
export default function Index() {
  const { me, isLoading, error, signInNotice, reload, signOut } = useSession();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color={colors.primary.DEFAULT} accessibilityLabel="Loading session" />
      </View>
    );
  }

  // Could not check the session (offline, server error). Do NOT grant access.
  if (error) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-surface p-6">
        <AppText className="text-center text-base text-muted" accessibilityRole="alert">
          {error}
        </AppText>
        <View className="w-full gap-3">
          <Button title="Retry" onPress={() => void reload()} />
          <Button title="Sign out" variant="outline" onPress={() => void signOut()} />
        </View>
      </View>
    );
  }

  if (!me) return <Redirect href={signInNotice ? "/login" : "/welcome"} />;
  if (!me.email_verified) return <Redirect href="/verify-email" />;
  if (me.mobile_pending) return <Redirect href="/recovery-mobile" />;
  if (me.role === "LANDLORD") return <Redirect href="/landlord" />;
  if (me.role === "TENANT") return <Redirect href="/tenant" />;
  return <Redirect href="/admin" />;
}
