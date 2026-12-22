import { Feather } from "@expo/vector-icons";
import { useEffect } from "react";
import { View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";
import { LiveWire } from "./LiveWire";

export const JOIN_STEPS = ["Find room", "Your details", "Verify"] as const;

type Props = {
  step: number;
  labels?: readonly string[];
  size?: "lg" | "sm";
};

const SIZES = {
  lg: { top: 24, sag: 110, cable: 5, node: 24, ring: 4, idle: 22, halo: 30, font: 20, height: 152 },
  sm: { top: 22, sag: 42, cable: 4, node: 16, ring: 3, idle: 14, halo: 20, font: 14, height: 76 },
} as const;

const HALF = 1400;

export function StepCable({ step, labels = JOIN_STEPS, size = "lg" }: Props) {
  const { width } = useWindowDimensions();
  const s = SIZES[size];
  const reduceMotion = useReducedMotion();

  const p0 = { x: -10, y: s.top };
  const p1 = { x: width / 2, y: s.top + s.sag };
  const p2 = { x: width + 10, y: s.top };
  const at = (t: number) => ({
    x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x,
    y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y,
  });
  const ts = labels.map((_, i) => (i + 1) / (labels.length + 1));
  const nodes = ts.map(at);

  const tNow = ts[Math.min(step, labels.length) - 1];
  const end = at(tNow);
  const cable = `M${p0.x} ${p0.y} Q${p1.x} ${p1.y} ${p2.x} ${p2.y}`;
  const live = `M${p0.x} ${p0.y} Q${p0.x + tNow * (p1.x - p0.x)} ${p0.y + tNow * (p1.y - p0.y)} ${end.x} ${end.y}`;

  const pulse = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    pulse.set(withRepeat(withTiming(1, { duration: HALF, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [pulse, reduceMotion]);

  const halo = useAnimatedStyle(() => ({
    opacity: 0.15 + 0.2 * pulse.value,
    transform: [{ scale: 0.95 + 0.12 * pulse.value }],
  }));
  const beat = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.03 * pulse.value }] }));

  return (
    <View
      style={{ width, height: s.height }}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${labels.length}: ${labels[step - 1]}`}
      accessibilityValue={{ min: 1, max: labels.length, now: step }}
    >
      <Svg width={width} height={s.height} style={{ position: "absolute" }}>
        <Path d={cable} fill="none" stroke="#1B2224" strokeWidth={s.cable} strokeLinecap="round" />
        <LiveWire d={live} width={6} currentOnly />
      </Svg>

      {nodes.map((n, i) => {
        const num = i + 1;
        const done = num < step;
        const active = num === step;
        const r = active || done ? s.node : s.idle;
        return (
          <View key={labels[i]} pointerEvents="none">
            {active ? (
              <Animated.View
                style={[
                  circle(n.x, n.y, s.halo),
                  { backgroundColor: colors.accent.DEFAULT },
                  halo,
                ]}
              />
            ) : null}
            <Animated.View
              style={[
                circle(n.x, n.y, r),
                active || done
                  ? { backgroundColor: colors.primary.DEFAULT, borderWidth: active ? s.ring : 0, borderColor: colors.glow.DEFAULT }
                  : { backgroundColor: colors.white, borderWidth: 3, borderColor: colors.line },
                { alignItems: "center", justifyContent: "center" },
                active ? beat : null,
              ]}
            >
              {done ? (
                <Feather name="check" size={s.font} color={colors.white} />
              ) : (
                <AppText
                  weight="extrabold"
                  style={{ fontSize: active ? s.font : s.font - 3, color: active ? colors.white : colors.faint }}
                >
                  {num}
                </AppText>
              )}
            </Animated.View>
            {size === "lg" ? (
              <AppText
                weight={active ? "extrabold" : "bold"}
                className={`text-xs ${active ? "text-primary" : "text-faint"}`}
                style={{ position: "absolute", top: n.y + s.node + 14, left: n.x - 50, width: 100, textAlign: "center" }}
              >
                {labels[i]}
              </AppText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function circle(x: number, y: number, r: number) {
  return { position: "absolute" as const, left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r };
}
