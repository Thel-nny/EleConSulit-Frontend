import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";
import { TealGradient } from "../landlord-home/TealGradient";

type Props = {
  hasNotifications?: boolean;
  onPressNotifications: () => void;
  /** The bolt: the selected property's billing settings (cutoff day, provider). */
  onPressSettings?: () => void;
  onScheduleNext?: () => void;
  scheduling?: boolean;
};

const ROUND = "h-11 w-11 items-center justify-center rounded-full";

/** Deep-teal hero of the Billing tab: wordmark, title and "+ Schedule next". */
export function BillingHeader({
  hasNotifications,
  onPressNotifications,
  onPressSettings,
  onScheduleNext,
  scheduling,
}: Props) {
  return (
    <View className="gap-3 overflow-hidden rounded-[32px] bg-primary-dark px-5 pb-7 pt-5">
      <TealGradient id="billing-header" dots />

      <View className="flex-row items-center justify-between">
        <AppText weight="extrabold" className="text-xl text-white">
          EleConSulit
        </AppText>
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={onPressNotifications}
            accessibilityRole="button"
            accessibilityLabel={hasNotifications ? "Notifications, new items" : "Notifications"}
            className={`${ROUND} bg-white/10 active:bg-white/20`}
          >
            <Feather name="bell" size={19} color={colors.white} />
            {hasNotifications ? (
              <View className="absolute right-[11px] top-[10px] h-2.5 w-2.5 rounded-full border-2 border-primary-dark bg-glow" />
            ) : null}
          </Pressable>
          {onPressSettings ? (
            <Pressable
              onPress={onPressSettings}
              accessibilityRole="button"
              accessibilityLabel="Billing settings: cutoff day and provider"
              className={`${ROUND} border-2 border-white/20 bg-white/15 active:bg-white/25`}
            >
              <Feather name="zap" size={18} color={colors.white} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <AppText weight="bold" className="mt-3 text-xs uppercase tracking-[2px] text-glow">
        Manage tenant charges
      </AppText>

      <View className="flex-row items-center justify-between gap-3">
        <AppText weight="extrabold" accessibilityRole="header" className="flex-1 text-[32px] leading-[36px] text-white">
          Billing{"\n"}cycles
        </AppText>
        {onScheduleNext ? (
          <Pressable
            onPress={onScheduleNext}
            disabled={scheduling}
            accessibilityRole="button"
            accessibilityLabel="Schedule next billing cycle"
            accessibilityState={{ busy: !!scheduling }}
            className="h-12 flex-row items-center gap-2 rounded-full bg-glow px-5 active:bg-glow-soft"
          >
            {scheduling ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <Feather name="plus" size={18} color={colors.ink} />
            )}
            <AppText weight="bold" className="text-[15px] text-ink">
              Schedule next
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <AppText className="text-[15px] leading-[21px] text-glow">
        Select a cycle to configure rates, review rooms, and inspect issued bills.
      </AppText>
    </View>
  );
}
