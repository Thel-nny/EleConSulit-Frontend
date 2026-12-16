import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { colors } from "../../lib/colors";

export function UnavailableState() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, padding: 24, gap: 14 }}>
      <Feather name="alert-circle" size={42} color={colors.danger} />
      <AppText weight="bold" style={{ color: colors.ink, fontSize: 20 }}>Destination unavailable</AppText>
      <View style={{ width: "100%" }}><Button title="Go to Home" onPress={() => router.replace("/landlord/landlord-home")} /></View>
    </View>
  );
}

export default UnavailableState;
