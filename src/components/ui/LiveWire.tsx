import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { G, Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DASH = 6;
const GAP = 24;

type Props = {
  d: string;
  color?: string;
  width?: number;
  currentD?: string;
  currentOnly?: boolean;
};


export function LiveWire({ d, color = "#1B2224", width = 7, currentD, currentOnly }: Props) {
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    offset.set(withRepeat(withTiming(-(DASH + GAP), { duration: 1100, easing: Easing.linear }), -1));
  }, [offset, reduceMotion]);

  const flow = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));

  return (
    <G>
      {currentOnly ? null : (
        <>
          <Path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
          <Path
            d={d}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={0.18}
            strokeWidth={Math.max(1.5, width / 3.5)}
            strokeLinecap="round"
            transform="translate(-1.5 -1.5)"
          />
        </>
      )}
      <AnimatedPath
        d={currentD ?? d}
        fill="none"
        stroke="#8FF3FF"
        strokeWidth={Math.max(2.5, width * 0.45)}
        strokeLinecap="round"
        strokeDasharray={[DASH, GAP]}
        animatedProps={flow}
      />
    </G>
  );
}
