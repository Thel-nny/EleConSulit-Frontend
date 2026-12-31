import { View } from "react-native";
import Animated, { FlipInXUp } from "react-native-reanimated";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";


function Wheel({ digit }: { digit: string }) {
  return (
    <View className="justify-center">
      <View
        className="h-[62px] w-[46px] items-center justify-center overflow-hidden rounded-xl bg-white"
        style={{
          shadowColor: colors.primary.dark,
          shadowOpacity: 0.16,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
          elevation: 3,
        }}
      >
        {/* Lower half a shade darker, like a physical split wheel. */}
        <View className="absolute bottom-0 left-0 right-0 h-1/2 bg-surface" />
        <Animated.View key={digit} entering={FlipInXUp.duration(380)}>
          <AppText weight="medium" className="text-[40px] leading-[48px] text-ink">
            {digit}
          </AppText>
        </Animated.View>
      </View>
      {/* Axle across the middle, with a pin on each side. */}
      <View pointerEvents="none" className="absolute left-[-4px] right-[-4px] flex-row items-center">
        <View className="h-[10px] w-[5px] rounded-sm bg-faint" />
        <View className="h-[1.5px] flex-1 bg-faint/60" />
        <View className="h-[10px] w-[5px] rounded-sm bg-faint" />
      </View>
    </View>
  );
}

type Props = {
  kwh: number;
  /** Right side of the header, e.g. "Jun 1 – 30". */
  periodLabel: string;
};

/** "318.7" as meter wheels: whole kWh (at least 3 wheels) + one tenths wheel. */
export function MechanicalOdometer({ kwh, periodLabel }: Props) {
  const tenthsTotal = Math.max(0, Math.round(kwh * 10));
  const whole = String(Math.floor(tenthsTotal / 10)).padStart(3, "0");
  const tenths = String(tenthsTotal % 10);

  return (
    <View
      className="gap-3 rounded-card border border-white/60 bg-surface px-5 pb-4 pt-5"
      accessible
      accessibilityLabel={`Total used, all rooms, ${whole}.${tenths} kilowatt hours, ${periodLabel}`}
    >
      <View className="flex-row items-center justify-between">
        <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-body">
          Total used · all rooms
        </AppText>
        <AppText weight="medium" className="text-[13px] text-body">
          {periodLabel}
        </AppText>
      </View>

      <View className="flex-row items-end justify-center gap-4">
        <View className="items-center gap-2">
          <View className="flex-row gap-2">
            {whole.split("").map((d, i) => (
              <Wheel key={`${whole.length}-${i}`} digit={d} />
            ))}
          </View>
          <AppText weight="bold" className="text-[11px] tracking-[2px] text-body">
            KWH
          </AppText>
        </View>
        <AppText weight="extrabold" className="mb-[34px] text-2xl text-ink">
          .
        </AppText>
        <View className="items-center gap-2">
          <Wheel digit={tenths} />
          <AppText weight="bold" className="text-[11px] tracking-[2px] text-body">
            TENTHS
          </AppText>
        </View>
      </View>
    </View>
  );
}
