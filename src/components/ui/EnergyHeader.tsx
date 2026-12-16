import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useEffect, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";
import { Rise } from "./Rise";

export type HeroProps = {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  /** Shown at the top of the card when there is no back button (e.g. the wordmark). */
  topLeft?: ReactNode;
};

type Props = HeroProps & { onBack?: () => void };


export function EnergyHeader({ title, eyebrow, subtitle, topLeft, onBack }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }}>
      <StatusBar style="dark" />
      <View
        accessibilityRole="header"
        className="gap-2.5 overflow-hidden bg-primary-dark px-5 pb-6 pt-[18px]"
        style={{ borderRadius: 28 }}
      >
        {/* Light from the top-right corner, as in the design. */}
        <Svg width="100%" height="100%" style={{ position: "absolute", top: 0, left: 0 }} pointerEvents="none">
          <Defs>
            <RadialGradient id="headerLight" cx="85%" cy="0%" r="75%">
              <Stop offset="0" stopColor="#0E6B72" />
              <Stop offset="1" stopColor={colors.primary.dark} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#headerLight)" />
        </Svg>

        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/10 active:bg-white/20"
          >
            <Feather name="arrow-left" size={20} color={colors.white} />
          </Pressable>
        ) : (
          (topLeft ?? null)
        )}

        {eyebrow ? (
          <Rise>
            <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-glow">
              {eyebrow}
            </AppText>
          </Rise>
        ) : null}
        <Rise delay={60}>
          <AppText weight="extrabold" className="text-[26px] leading-[30px] text-white">
            {title}
          </AppText>
        </Rise>
        {subtitle ? (
          <Rise delay={140}>
            <AppText className="text-sm leading-[19px] text-glow">{subtitle}</AppText>
          </Rise>
        ) : null}
      </View>
    </View>
  );
}

export function PulseBolt() {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
      ),
    );
  }, [pulse, reduceMotion]);

  const ring = useAnimatedStyle(() => ({
    opacity: 0.35 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.25 }],
  }));

  return (
    <View className="h-11 w-11 items-center justify-center" accessible={false}>
      <Animated.View
        style={[
          { position: "absolute", width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.accent.DEFAULT },
          ring,
        ]}
      />
      <View className="h-10 w-10 items-center justify-center rounded-full bg-accent">
        <Feather name="zap" size={18} color={colors.primary.dark} />
      </View>
    </View>
  );
}
