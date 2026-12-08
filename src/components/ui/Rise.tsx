import type { ReactNode } from "react";
import Animated, { FadeInDown } from "react-native-reanimated";

/**
 * Fades its children in while sliding them up, `delay` ms after the screen opens.
 * Give each section a slightly bigger delay (0, 80, 160…) so they arrive one by one.
 * Reanimated skips it automatically when the phone's "reduce motion" setting is on.
 */
export function Rise({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  return <Animated.View entering={FadeInDown.duration(450).delay(delay)}>{children}</Animated.View>;
}
