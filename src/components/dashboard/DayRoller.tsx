import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/colors";
import { ShortDay, type BillingPeriod } from "../../lib/TenantDashboard";
import { AppText } from "../ui/AppText";

const ROLLER_W = 32;
const ROLLER_H = 48;
const RIDGE = 8; // gap between the roller's ridges

/**
 * The billing period as a groove with a tick per day and a roller that sits on today.
 * Each day it moves one tick to the right, reaching the end on the last day. Its
 * ridges scroll so it looks like it is turning (still when "reduce motion" is on).
 */
export function DayRoller({ period }: { period: BillingPeriod }) {
  const reduceMotion = useReducedMotion();
  const spin = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    spin.set(withRepeat(withTiming(RIDGE, { duration: 900, easing: Easing.linear }), -1));
  }, [spin, reduceMotion]);
  const ridges = useAnimatedStyle(() => ({ transform: [{ translateY: spin.value - RIDGE }] }));

  const progress = period.length > 1 ? (period.day - 1) / (period.length - 1) : 1;
  const percent = `${Math.round(Math.min(1, Math.max(0, progress)) * 1000) / 10}%` as const;
  const left = period.daysLeft === 0 ? "Last day" : period.daysLeft === 1 ? "1 day to go" : `${period.daysLeft} days to go`;

  return (
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between">
        <AppText className="text-[13px] text-muted">
          Day {period.day} of {period.length}
        </AppText>
        <AppText weight="extrabold" className="text-[15px] text-primary">
          {left}
        </AppText>
      </View>
      <View
        className="h-[62px]"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Billing period: day ${period.day} of ${period.length}, ${left}`}
        accessibilityValue={{ min: 1, max: period.length, now: period.day }}
      >
        {/* Groove, filled up to the roller */}
        <View className="absolute left-0 right-0 top-[22px] h-3 rounded-md bg-tile" />
        <View className="absolute left-0 top-[22px] h-3 rounded-md bg-primary" style={{ width: percent }} />
        {/* A tick per day */}
        <View className="absolute left-1.5 right-1.5 top-10 h-1.5 flex-row justify-between">
          {Array.from({ length: period.length }, (_, i) => (
            <View key={i} className="h-1.5 w-[1.5px]" style={{ backgroundColor: i < period.day ? colors.primary.DEFAULT : "#A9C8CE" }} />
          ))}
        </View>
        {/* The roller */}
        <View
          className="absolute top-1 overflow-hidden rounded-[9px]"
          style={{
            left: percent,
            marginLeft: -ROLLER_W / 2,
            width: ROLLER_W,
            height: ROLLER_H,
            shadowColor: colors.ink,
            shadowOpacity: 0.3,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 3 },
            elevation: 4,
          }}
        >
          <Svg width={ROLLER_W} height={ROLLER_H} style={{ position: "absolute" }}>
            <Defs>
              <LinearGradient id="rollerShade" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#03454A" />
                <Stop offset="0.32" stopColor={colors.accent.DEFAULT} />
                <Stop offset="0.52" stopColor={colors.glow.soft} />
                <Stop offset="0.76" stopColor={colors.accent.DEFAULT} />
                <Stop offset="1" stopColor="#03454A" />
              </LinearGradient>
            </Defs>
            <Rect width={ROLLER_W} height={ROLLER_H} fill="url(#rollerShade)" />
          </Svg>
          <Animated.View style={[{ position: "absolute", left: 0, right: 0, top: 0, height: ROLLER_H + RIDGE }, ridges]}>
            <Svg width={ROLLER_W} height={ROLLER_H + RIDGE}>
              {Array.from({ length: Math.ceil((ROLLER_H + RIDGE) / RIDGE) }, (_, i) => (
                <Line key={i} x1="0" y1={i * RIDGE + 1} x2={ROLLER_W} y2={i * RIDGE + 1} stroke={colors.white} strokeOpacity={0.4} strokeWidth={2} />
              ))}
            </Svg>
          </Animated.View>
        </View>
        <AppText weight="bold" className="absolute bottom-0 left-0 text-[11px] text-muted">
          {ShortDay(period.start)}
        </AppText>
        <AppText weight="bold" className="absolute bottom-0 right-0 text-[11px] text-muted">
          {ShortDay(period.end)}
        </AppText>
      </View>
    </View>
  );
}
