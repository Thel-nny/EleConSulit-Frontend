import { Redirect } from "expo-router";
import { ActivityIndicator, Button, StyleSheet, Text, View } from "react-native";
import { useSession } from "../lib/session";

/** Shows nothing itself: sends each user to the root for their role. */
export default function Index() {
  const { me, isLoading, error, reload, signOut } = useSession();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator accessibilityLabel="Loading session" />
      </View>
    );
  }

  // Could not check the session (offline, server down). Do NOT grant access.
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
        <Button title="Retry" onPress={() => void reload()} />
        <Button title="Sign out" onPress={() => void signOut()} />
      </View>
    );
  }

  if (me?.role === "LANDLORD") return <Redirect href="/landlord" />;
  if (me?.role === "TENANT") return <Redirect href="/tenant" />;
  if (me?.role === "ADMIN") return <Redirect href="/admin" />;
  return <Redirect href="/welcome" />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  error: { textAlign: "center", marginBottom: 8 },
});
