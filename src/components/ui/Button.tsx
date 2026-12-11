import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";
import type { IconName } from "./IconTile";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "energy" | "outline";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
};

const STYLE = {
  primary: { box: "bg-primary active:bg-primary-dark", text: "text-white", fg: colors.white },
  energy: { box: "bg-accent", text: "text-ink", fg: colors.ink },
  outline: { box: "border-[1.5px] border-primary bg-white active:bg-primary-tint", text: "text-primary", fg: colors.primary.DEFAULT },
} as const;

export function Button({ title, onPress, variant = "primary", icon, loading, disabled }: Props) {
  const inactive = disabled || loading;
  const s = STYLE[variant];
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => scale.set(withSpring(0.97, { duration: 120 }))}
        onPressOut={() => scale.set(withSpring(1, { duration: 200 }))}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: !!inactive, busy: !!loading }}
        className={`h-14 flex-row items-center justify-center rounded-full px-6 ${s.box} ${inactive ? "opacity-50" : ""}`}
      >
        {loading ? (
          <ActivityIndicator color={s.fg} />
        ) : (
          <View className="flex-row items-center gap-2">
            {icon ? <Feather name={icon} size={18} color={s.fg} /> : null}
            <AppText weight="bold" className={`text-base ${s.text}`}>
              {title}
            </AppText>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
