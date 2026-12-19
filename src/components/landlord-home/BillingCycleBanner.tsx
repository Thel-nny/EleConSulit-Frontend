import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";

type Props = {
  /** e.g. "June 1–30" */
  periodLabel: string;
  status?: string;
  onPress: () => void;
};``

export function BillingCycleBanner({ periodLabel, status = "readings ongoing", onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View billing cycle, ${periodLabel}, ${status}`}
      className="flex-row items-center justify-between rounded-[28px] bg-primary py-4 pl-6 pr-4 active:bg-primary-dark"
    >
      <View className="flex-1 gap-0.5">
        <AppText weight="extrabold" className="text-xl text-white">
          View billing cycle
        </AppText>
        <AppText className="text-[15px] text-glow">
          {periodLabel} · {status}
        </AppText>
      </View>
      <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-dark">
        <Feather name="arrow-right" size={20} color={colors.white} />
      </View>
    </Pressable>
  );
}
