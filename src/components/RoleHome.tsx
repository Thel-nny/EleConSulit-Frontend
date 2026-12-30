import { router } from "expo-router";
import { Button, StyleSheet, Text, View } from "react-native";
import { useSession } from "../lib/session";

/** Placeholder home screen shared by the three roles until real screens exist. */
export function RoleHome({ title }: { title: string }) {
  const { me, signOut } = useSession();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text>Signed in as {me?.display_name}</Text>
      <Button
        title={me?.mobile ? "Recovery mobile" : "Add a recovery mobile"}
        onPress={() => router.push("/recovery-mobile")}
      />
      <Button title="Sign out" onPress={() => void signOut()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  title: { fontSize: 20, fontWeight: "bold" },
});
