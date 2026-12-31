import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";

type Props = {
  hasNotifications: boolean;
  onPressNotifications: () => void;
};

export function TopHeader({ hasNotifications, onPressNotifications }: Props) {
  return (
    <View className="flex-row items-center justify-between">
      <AppText weight="extrabold" className="text-[16px] text-ink">EleConSulit</AppText>
      <Pressable
        onPress={onPressNotifications}
        accessibilityRole="button"
        accessibilityLabel={hasNotifications ? "Notifications, new items" : "Notifications"}
        className="h-[44px] w-[44px] items-center justify-center rounded-full border border-line bg-white active:bg-primary-tint"
      >
        <Feather name="bell" size={17} color={colors.primary.dark} />
        {hasNotifications && <View className="absolute right-[9px] top-[8px] h-[10px] w-[10px] rounded-full border border-white bg-primary" />}
      </Pressable>
    </View>
  );
}
