import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { colors } from "../../lib/colors";

export type IconName = ComponentProps<typeof Feather>["name"];

type Props = {
  icon: IconName;
  /**
   * tint: pale green + green icon.  neutral: cream + dark icon.
   * solid: green + yellow icon.  energy: yellow + dark green icon.  warm: peach (warnings).
   */
  tone?: "tint" | "neutral" | "solid" | "energy" | "warm";
  size?: "sm" | "md" | "lg";
  /** Circle instead of a rounded square. */
  round?: boolean;
};

const BOX = { sm: "h-10 w-10", md: "h-12 w-12", lg: "h-16 w-16" } as const;
const ICON = { sm: 18, md: 20, lg: 28 } as const;
const BG = {
  tint: "bg-primary-tint",
  neutral: "bg-tile",
  solid: "bg-primary",
  energy: "bg-energy",
  warm: "bg-peach-soft",
} as const;
const FG = {
  tint: colors.primary.DEFAULT,
  neutral: colors.ink,
  solid: colors.energy.DEFAULT,
  energy: colors.primary.dark,
  warm: colors.danger,
} as const;

/** A rounded square (or circle) with an icon: home, user, building, mail… */
export function IconTile({ icon, tone = "tint", size = "md", round = false }: Props) {
  return (
    <View
      className={`items-center justify-center ${BOX[size]} ${BG[tone]} ${round ? "rounded-full" : "rounded-field"}`}
    >
      <Feather name={icon} size={ICON[size]} color={FG[tone]} />
    </View>
  );
}
