import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";
import { Rise } from "./Rise";

const DOME = 580;
const DEPTH = 200;
const GLOW = 40;

const PITCH = 11;
const MIN_DOT = 0.5;
const MAX_DOT = 4.2;
const LOOP_MS = 24000;

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = { title: string; subtitle?: string; onBack?: () => void };


export function DomeHeader({ title, subtitle, onBack }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const bottom = insets.top + DEPTH;
  const r = DOME / 2;
  const cx = width / 2;
  const cy = bottom - r;
  const sourceY = insets.top + 110; 
  const dots = useMemo(() => {
    const list: number[] = [];
    for (let y = PITCH / 2; y < bottom; y += PITCH) {
      for (let x = PITCH / 2; x < width; x += PITCH) {
        const fromCentre = Math.hypot(x - cx, y - cy);
        if (fromCentre >= r - MAX_DOT) continue;
        const toRim = (r - fromCentre) / 90;
        list.push(x, y, Math.min(1, toRim) ** 1.5);
      }
    }
    return list;
  }, [width, bottom, cx, cy, r]);

  const phase = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    phase.set(withRepeat(withTiming(2 * Math.PI, { duration: LOOP_MS, easing: Easing.linear }), -1));
  }, [phase, reduceMotion]);

  const field = useAnimatedProps(() => {
    const p = phase.value;
    let d = "";
    for (let i = 0; i < dots.length; i += 3) {
      const x = dots[i];
      const y = dots[i + 1];
      const weight = dots[i + 2];
      const ring = Math.sin(Math.hypot(x - cx, y - sourceY) / 24 - p * 3); // rings rolling outward
      const swell = Math.sin((x * 0.7 + y) / 55 - p * 2); // slower diagonal wave
      const level = weight * Math.min(1, Math.max(0, 0.45 + 0.35 * ring + 0.25 * swell));
      const size = Math.round((MIN_DOT + (MAX_DOT - MIN_DOT) * level * level) * 2) / 2;
      const h = size / 2;
      d += `M${x - h} ${y - h}h${size}v${size}h${-size}z`;
    }
    return { d };
  });

  return (
    <View style={{ height: bottom + GLOW }} accessibilityRole="header">
      <StatusBar style="light" />
      <Svg width={width} height={bottom + GLOW} style={{ position: "absolute" }}>
        <Defs>
          <RadialGradient id="domeFill" cx="50%" cy="85%" r="60%">
            <Stop offset="0" stopColor="#063A40" />
            <Stop offset="0.45" stopColor="#00222A" />
            <Stop offset="1" stopColor="#001115" />
          </RadialGradient>
          <RadialGradient id="domeGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.accent.DEFAULT} stopOpacity={0.45} />
            <Stop offset="1" stopColor={colors.accent.DEFAULT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={bottom - 4} rx={150} ry={45} fill="url(#domeGlow)" />
        <Circle cx={cx} cy={cy} r={r} fill="url(#domeFill)" />
        <AnimatedPath fill={colors.glow.DEFAULT} fillOpacity={0.26} animatedProps={field} />
      </Svg>

      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          className="absolute left-[18px] h-10 w-10 items-center justify-center rounded-full bg-white/10 active:bg-white/20"
          style={{ top: insets.top + 12 }}
        >
          <Feather name="arrow-left" size={20} color={colors.white} />
        </Pressable>
      ) : null}

      <View className="absolute left-6 right-6 items-center gap-1.5" style={{ top: insets.top + 70 }}>
        <Rise>
          <AppText weight="extrabold" className="text-center text-[34px] leading-[40px] text-white">
            {title}
          </AppText>
        </Rise>
        {subtitle ? (
          <Rise delay={100}>
            <AppText className="text-center text-sm leading-5 text-glow">{subtitle}</AppText>
          </Rise>
        ) : null}
      </View>
    </View>
  );
}
