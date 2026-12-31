import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";
import { TealGradient } from "../landlord-home/TealGradient";

type Props = {
  hasNotifications: boolean;
  onPressNotifications: () => void;
  onPressSettings?: () => void;
};

const ROUND = "h-11 w-11 items-center justify-center rounded-full";

export function BillingHeader({ hasNotifications, onPressNotifications, onPressSettings }: Props) {
  return (
    <View className="-mx-1 gap-4 overflow-hidden rounded-[28px] bg-primary-dark px-5 pb-6 pt-4">
      <TealGradient id="billing-header" />

      <View className="flex-row items-center justify-between">
        <AppText weight="extrabold" className="text-lg text-white">
          EleConSulit
        </AppText>
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={onPressNotifications}
            accessibilityRole="button"
            accessibilityLabel={hasNotifications ? "Notifications, pending tenant requests" : "Notifications"}
            className={`${ROUND} bg-white/10 active:bg-white/20`}
          >
            <Feather name="bell" size={19} color={colors.white} />
            {hasNotifications ? (
              <View className="absolute right-2.5 top-2 h-2.5 w-2.5 rounded-full border-2 border-primary bg-glow-soft" />
            ) : null}
          </Pressable>
          {onPressSettings ? (
            <Pressable
              onPress={onPressSettings}
              accessibilityRole="button"
              accessibilityLabel="Edit property and billing settings"
              className={`${ROUND} border-2 border-white/20 bg-white/15 active:bg-white/25`}
            >
              <Feather name="zap" size={18} color={colors.white} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="gap-1.5">
        <AppText weight="extrabold" accessibilityRole="header" className="text-[26px] leading-8 text-white">
          Landlord Billing
        </AppText>
        <AppText className="text-sm text-glow-soft">Prepare and send room bills</AppText>
      </View>
    </View>
  );
}
