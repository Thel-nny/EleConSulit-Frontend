import { View } from "react-native";
import { AppText } from "./AppText";

/** ───── OR ───── between two choices. */
export function OrDivider() {
  return (
    <View className="flex-row items-center gap-3" accessible={false}>
      <View className="h-px flex-1 bg-line" />
      <AppText weight="semibold" className="text-xs text-faint">
        OR
      </AppText>
      <View className="h-px flex-1 bg-line" />
    </View>
  );
}
