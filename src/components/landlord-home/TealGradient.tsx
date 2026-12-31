import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/colors";

type Props = {
  /** Unique per screen: SVG gradient ids are global on web. */
  id: string;
  /** Faint grid lines over the gradient (the overview card). */
  grid?: boolean;
  /** Faint dot texture on the right half (the billing cards). */
  dots?: boolean;
};

/**
 * Deep-teal backdrop, lit from the top-right. Put it first inside an overflow-hidden card
 * that also has bg-primary-dark (shown for the first frame, before the size is known).
 *
 * The SVG is sized in pixels from onLayout, not "100%": on iOS a percentage is measured
 * once, so when the card grew later (buttons appearing after data loads) the gradient
 * stayed small and the card looked cut off.
 */
export function TealGradient({ id, grid, dots }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== size.width || height !== size.height) setSize({ width, height });
      }}
    >
      {size.width > 0 ? (
        <Svg width={size.width} height={size.height}>
          <Defs>
            <LinearGradient id={`${id}-fill`} x1="1" y1="0" x2="0.3" y2="1">
              <Stop offset="0" stopColor={colors.primary.DEFAULT} />
              <Stop offset="1" stopColor={colors.primary.dark} />
            </LinearGradient>
            {grid ? (
              <Pattern id={`${id}-grid`} width="26" height="26" patternUnits="userSpaceOnUse">
                <Path d="M26 0H0V26" fill="none" stroke={colors.glow.DEFAULT} strokeOpacity={0.08} strokeWidth={1} />
              </Pattern>
            ) : null}
            {dots ? (
              <Pattern id={`${id}-dots`} width="9" height="9" patternUnits="userSpaceOnUse">
                <Circle cx="4.5" cy="4.5" r="1.1" fill={colors.glow.DEFAULT} fillOpacity={0.16} />
              </Pattern>
            ) : null}
          </Defs>
          <Rect width={size.width} height={size.height} fill={`url(#${id}-fill)`} />
          {grid ? <Rect width={size.width} height={size.height} fill={`url(#${id}-grid)`} /> : null}
          {dots ? (
            <Rect x={size.width * 0.55} width={size.width * 0.45} height={size.height} fill={`url(#${id}-dots)`} />
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}
