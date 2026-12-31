import { router } from "expo-router";
import { useSession } from "../../../lib/session";
import { View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";

export default function LandlordProfile() {
  const { me, signOut } = useSession();
  return (
    <View className="flex-1 justify-center gap-3 bg-surface p-6">
      <AppText weight="extrabold" className="text-2xl text-primary">Profile</AppText>
      <AppText className="text-base text-muted">{me?.display_name}</AppText>
      <AppText className="text-base text-muted">{me?.email}</AppText>
      <Button title={me?.mobile ? "Recovery mobile" : "Add a recovery mobile"} variant="outline" onPress={() => router.push("/recovery-mobile")} />
      <Button title="Sign out" variant="outline" onPress={() => void signOut()} />
    </View>
  );
}
