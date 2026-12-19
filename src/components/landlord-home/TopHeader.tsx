import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";

type Props = {
  initial: string;
  hasNotifications?: boolean;
  onPressNotifications: () => void;
  onPressProfile: () => void;
};

/** Wordmark on the left; bell and profile avatar on the right. */
export function TopHeader({ initial, hasNotifications, onPressNotifications, onPressProfile }: Props) {
  return (
    <View className="flex-row items-center justify-between">
      <AppText weight="extrabold" className="text-xl text-ink">
        EleConSulit
      </AppText>

      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={onPressNotifications}
          accessibilityRole="button"
          accessibilityLabel={hasNotifications ? "Notifications, new items" : "Notifications"}
          className="h-12 w-12 items-center justify-center rounded-full border border-line bg-white active:bg-primary-tint"
        >
          <Feather name="bell" size={20} color={colors.primary.dark} />
          {hasNotifications ? (
            <View className="absolute right-[13px] top-[11px] h-2.5 w-2.5 rounded-full border-2 border-white bg-primary-dark" />
          ) : null}
        </Pressable>

        <Pressable
          onPress={onPressProfile}
          accessibilityRole="button"
          accessibilityLabel="Your profile"
          className="h-[52px] w-[52px] items-center justify-center rounded-full border-[3px] border-primary-tint bg-primary active:bg-primary-dark"
        >
          <AppText weight="bold" className="text-lg text-white">
            {initial}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}
