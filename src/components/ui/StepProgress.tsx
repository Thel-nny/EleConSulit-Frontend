import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";

/**
 * Progress drawn as a battery: one cell per step, cells up to `step` charge up
 * (fill with lime) when the screen opens. "Step 1 of 2" is written beside it.
 */
export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <View
      className="flex-row items-center gap-3"
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${total}`}
      accessibilityValue={{ min: 1, max: total, now: step }}
    >
      <View className="flex-row items-center">
        <View className="h-6 w-28 flex-row gap-1 rounded-md border-2 border-primary p-0.5">
          {Array.from({ length: total }, (_, i) => (
            <Cell key={i} filled={i < step} delay={i * 180} />
          ))}
        </View>
        <View className="h-2.5 w-1 rounded-r-sm bg-primary" />
      </View>
      <AppText weight="bold" className="text-xs uppercase tracking-wider text-muted">
        Step {step} of {total}
      </AppText>
    </View>
  );
}

function Cell({ filled, delay }: { filled: boolean; delay: number }) {
  const level = useSharedValue(0);
  useEffect(() => {
    if (filled) level.set(withDelay(delay, withTiming(1, { duration: 350 })));
  }, [filled, delay, level]);
  const fill = useAnimatedStyle(() => ({ width: `${level.value * 100}%` }));

  return (
    <View className="flex-1 overflow-hidden rounded-sm bg-tile">
      <Animated.View style={[{ height: "100%", backgroundColor: colors.lime.DEFAULT }, fill]} />
    </View>
  );
}
