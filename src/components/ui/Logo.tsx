import { Feather } from "@expo/vector-icons";
import { View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";

type Props = {
  /** light: on the dark green header. dark: on the cream page. */
  tone?: "light" | "dark";
  /** Hide the bolt tile (the header already shows a pulsing bolt). */
  showTile?: boolean;
  subtitle?: string;
};

/** "elecon" + "sulit" in the accent color, with an optional bolt tile. */
export function Logo({ tone = "dark", showTile = true, subtitle }: Props) {
  const light = tone === "light";
  return (
    <View className="flex-row items-center gap-3" accessibilityRole="header" accessibilityLabel="EleConSulit">
      {showTile ? (
        <View className="h-11 w-11 items-center justify-center rounded-field bg-primary">
          <Feather name="zap" size={20} color={colors.energy.DEFAULT} />
        </View>
      ) : null}
      <View>
        <AppText weight="extrabold" className={`text-lg ${light ? "text-white" : "text-ink"}`}>
          elecon
          <AppText weight="extrabold" className={`text-lg ${light ? "text-energy" : "text-primary"}`}>
            sulit
          </AppText>
        </AppText>
        {subtitle ? (
          <AppText
            weight="semibold"
            className={`text-[10px] uppercase tracking-widest ${light ? "text-white/60" : "text-faint"}`}
          >
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
