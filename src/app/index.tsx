import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AppText } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { colors } from "../lib/colors";
import { useSession } from "../lib/session";


export default function Index() {
  const { me, isLoading, error, signInNotice, reload, signOut } = useSession();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color={colors.primary.DEFAULT} accessibilityLabel="Loading session" />
      </View>
    );
  }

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
