import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";

type Props = {
  status: string;
  onPress: () => void;
};

export function BillingCycleBanner({ status, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View billing cycle, ${status}`}
      className="flex-row items-center justify-between rounded-[26px] bg-primary py-[13px] pl-[22px] pr-[15px] active:bg-primary-dark"
    >
      <View className="flex-1 gap-0.5">
        <AppText weight="extrabold" className="text-[18px] text-white">
          View billing cycle
        </AppText>
        <AppText className="text-[13px] text-glow-soft">
          {status}
        </AppText>
      </View>
      <View className="h-[45px] w-[45px] items-center justify-center rounded-full bg-primary-dark">
        <Feather name="arrow-right" size={16} color={colors.white} />
      </View>
    </Pressable>
  );
}
