import { Feather } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The text next to the box. The whole row is tappable. */
  children: ReactNode;
  accessibilityLabel: string;
};

export function Checkbox({ checked, onChange, children, accessibilityLabel }: Props) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      className="flex-row items-center gap-3 py-1"
    >
      <View
        className={`h-5 w-5 items-center justify-center rounded border ${
          checked ? "border-primary bg-primary" : "border-faint bg-white"
        }`}
      >
        {checked ? <Feather name="check" size={14} color={colors.white} /> : null}
      </View>
      <View className="flex-1">{children}</View>
    </Pressable>
  );
}
