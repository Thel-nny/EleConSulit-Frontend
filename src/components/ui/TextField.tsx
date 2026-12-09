import { Feather } from "@expo/vector-icons";
import { forwardRef, useState } from "react";
import {
  Pressable,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { colors } from "../../lib/colors";
import { fonts } from "../../lib/fonts";
import { AppText } from "./AppText";
import type { IconName } from "./IconTile";

type Props = Omit<TextInputProps, "secureTextEntry"> & {
  label: string;
  icon?: IconName;
  /** Shown in red under the field. */
  error?: string;
  /** Password field: hides the text and adds the eye button. */
  secure?: boolean;
};

/**
 * Underlined field (as in the sign-in design). On focus a green bar charges along
 * the underline from left to right.
 */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { label, icon, error, secure, ...inputProps },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const charge = useSharedValue(0);
  const bar = useAnimatedStyle(() => ({ width: `${charge.value * 100}%` }));

  const iconColor = error ? colors.danger : focused ? colors.primary.DEFAULT : colors.faint;

  return (
    <View className="gap-1">
      <AppText weight="bold" className="text-xs uppercase tracking-wider text-muted">
        {label}
      </AppText>
      <View className="h-12 flex-row items-center gap-3">
        {icon ? <Feather name={icon} size={18} color={iconColor} /> : null}
        <TextInput
          ref={ref}
          {...inputProps}
          accessibilityLabel={label}
          secureTextEntry={secure && hidden}
          placeholderTextColor={colors.faint}
          onFocus={(e) => {
            setFocused(true);
            charge.set(withTiming(1, { duration: 280 }));
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            charge.set(withTiming(0, { duration: 200 }));
            inputProps.onBlur?.(e);
          }}
          className="h-full flex-1 text-base text-ink"
          style={{ fontFamily: fonts.medium }}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Feather name={hidden ? "eye" : "eye-off"} size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {/* Underline: grey (red on error), with the green focus bar on top. */}
      <View className={`h-0.5 w-full ${error ? "bg-danger" : "bg-line"}`}>
        <Animated.View style={[{ height: 2, backgroundColor: colors.primary.DEFAULT }, bar]} />
      </View>
      {error ? (
        <AppText className="mt-1 text-sm text-danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
});
