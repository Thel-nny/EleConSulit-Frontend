import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, type ReactNode } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Line, Path, Polyline } from "react-native-svg";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);

/** How far the lightning-bolt teeth reach below the header's flat edge. */
const SPIKE = 46;
/** Meter grid spacing inside the header. */
const GRID = 28;

export type HeroProps = {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  /** tall: the welcome screen. compact: forms. */
  size?: "tall" | "compact";
  /** Shown in the top row instead of the back button (e.g. the wordmark). */
  topLeft?: ReactNode;
};

type Props = HeroProps & { onBack?: () => void };

/**
 * The dark green header on every main screen. Its bottom edge is a row of sharp
 * lightning-bolt "drips" with a lime line that draws itself along them; inside, a
 * meter grid and a yellow waveform scroll past. All motion stops when the phone's
 * "reduce motion" setting is on.
 */
export function EnergyHeader({ title, eyebrow, subtitle, size = "compact", topLeft, onBack }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const bodyHeight = insets.top + (size === "tall" ? 290 : 190);
  const { fill, edge, edgeLength } = useMemo(() => spikeEdge(width, bodyHeight), [width, bodyHeight]);

  // 1) The lime trace along the spikes draws from left to right once.
  const draw = useSharedValue(reduceMotion ? 0 : edgeLength);
  useEffect(() => {
    if (reduceMotion) return;
    draw.set(withTiming(0, { duration: 1400, easing: Easing.out(Easing.cubic) }));
  }, [draw, reduceMotion]);
  const traceProps = useAnimatedProps(() => ({ strokeDashoffset: draw.value }));

  // 2) The waveform scrolls forever. It is two screens wide and repeats every
  //    width/2, so sliding it one screen left and jumping back is seamless.
  const shift = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    shift.set(withRepeat(withTiming(-width, { duration: 7000, easing: Easing.linear }), -1));
  }, [shift, width, reduceMotion]);
  const waveStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));

  return (
    <View style={{ height: bodyHeight + SPIKE }} accessibilityRole="header">
      <StatusBar style="light" />

      <Svg width={width} height={bodyHeight + SPIKE} style={{ position: "absolute" }}>
        <Path d={fill} fill={colors.primary.DEFAULT} />
        {/* Meter grid, very faint, only on the flat part of the header. */}
        {Array.from({ length: Math.ceil(width / GRID) }, (_, i) => (
          <Line
            key={`v${i}`}
            x1={i * GRID}
            y1={0}
            x2={i * GRID}
            y2={bodyHeight}
            stroke={colors.white}
            strokeOpacity={0.05}
          />
        ))}
        {Array.from({ length: Math.ceil(bodyHeight / GRID) }, (_, i) => (
          <Line
            key={`h${i}`}
            x1={0}
            y1={i * GRID}
            x2={width}
            y2={i * GRID}
            stroke={colors.white}
            strokeOpacity={0.05}
          />
        ))}
        <AnimatedPolyline
          points={edge}
          fill="none"
          stroke={colors.lime.DEFAULT}
          strokeWidth={3}
          strokeLinejoin="miter"
          strokeMiterlimit={10}
          strokeDasharray={[edgeLength, edgeLength]}
          animatedProps={traceProps}
        />
      </Svg>

      {/* The scrolling waveform, clipped to the flat part of the header. */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 0, right: 0, bottom: SPIKE * 2, height: 70, overflow: "hidden" }}
      >
        <Animated.View style={[{ width: width * 2, height: 70 }, waveStyle]}>
          <Svg width={width * 2} height={70}>
            <Polyline
              points={triangleWave(width * 2, width / 2, 70)}
              fill="none"
              stroke={colors.energy.DEFAULT}
              strokeOpacity={0.28}
              strokeWidth={2}
              strokeLinejoin="miter"
            />
          </Svg>
        </Animated.View>
      </View>

      <View className="px-6" style={{ paddingTop: insets.top + 10 }}>
        <View className="h-11 flex-row items-center justify-between">
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
              className="h-11 w-11 items-center justify-center rounded-full border border-white/25 active:bg-white/10"
            >
              <Feather name="arrow-left" size={20} color={colors.white} />
            </Pressable>
          ) : (
            (topLeft ?? <View />)
          )}
          <PulseBolt />
        </View>

        <View className={size === "tall" ? "mt-10 gap-3" : "mt-5 gap-2"}>
          {eyebrow ? (
            <AppText weight="bold" className="text-xs uppercase tracking-[2px] text-lime">
              {eyebrow}
            </AppText>
          ) : null}
          <AppText
            weight="extrabold"
            className={size === "tall" ? "text-[34px] leading-[40px] text-white" : "text-[28px] leading-[34px] text-white"}
          >
            {title}
          </AppText>
          {subtitle ? (
            <AppText className="text-[15px] leading-[22px] text-white/75">{subtitle}</AppText>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** A yellow bolt in a dark circle with a ring that pulses outward, like a live signal. */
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
    opacity: 0.55 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.7 }],
  }));

  return (
    <View className="h-11 w-11 items-center justify-center" accessible={false}>
      <Animated.View
        style={[
          { position: "absolute", width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.energy.DEFAULT },
          ring,
        ]}
      />
      <View className="h-10 w-10 items-center justify-center rounded-full bg-energy">
        <Feather name="zap" size={18} color={colors.primary.dark} />
      </View>
    </View>
  );
}

/** How deep each bolt reaches (× SPIKE), repeated across the screen: uneven, like drips. */
const BOLT_DEPTHS = [0.55, 1, 0.4, 0.8, 0.5, 0.95, 0.65];

/**
 * The header's bottom edge: a row of "drips" like the reference design, but each drip
 * is a sharp lightning bolt: a stroke down, a jog to the right (the ⚡ zig), then
 * down to the tip and straight back up. Depths vary so it doesn't look stamped.
 * Returns the filled header shape, the edge as polyline points, and the edge length
 * (for the draw-in animation).
 */
function spikeEdge(width: number, base: number) {
  const teeth = Math.max(4, Math.round(width / 72));
  const tw = width / teeth;
  const pts: [number, number][] = [];
  for (let i = 0; i < teeth; i++) {
    const x = i * tw;
    const d = BOLT_DEPTHS[i % BOLT_DEPTHS.length] * SPIKE;
    pts.push(
      [x, base],
      [x + tw * 0.18, base],
      [x + tw * 0.36, base + d * 0.55], // first stroke down
      [x + tw * 0.58, base + d * 0.42], // jog right: the bolt's zig
      [x + tw * 0.5, base + d], // tip
      [x + tw * 0.84, base],
    );
  }
  pts.push([width, base]);

  const fill =
    `M0,0 H${width} V${base} ` +
    [...pts].reverse().map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(" ") +
    " Z";
  const edge = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  let edgeLength = 0;
  for (let i = 1; i < pts.length; i++) {
    edgeLength += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return { fill, edge, edgeLength: Math.ceil(edgeLength) };
}

/** A sharp (triangle) wave `length` wide, repeating every `period`, centred in `height`. */
function triangleWave(length: number, period: number, height: number): string {
  const mid = height / 2;
  const amp = height * 0.32;
  const pts: string[] = [];
  for (let x = 0; x <= length + 0.1; x += period / 4) {
    const phase = Math.round((x % period) / (period / 4)) % 4;
    const y = phase === 1 ? mid - amp : phase === 3 ? mid + amp : mid;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}
