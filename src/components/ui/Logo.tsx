import { Feather } from "@expo/vector-icons";
import { View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";

type Props = {
  tone?: "light" | "dark";
  showTile?: boolean;
  subtitle?: string;
};

export function Logo({ tone = "dark", showTile = true, subtitle }: Props) {
  const light = tone === "light";
  return (
    <View className="flex-row items-center gap-3" accessibilityRole="header" accessibilityLabel="EleConSulit">
      {showTile ? (
        <View className="h-11 w-11 items-center justify-center rounded-field bg-primary">
          <Feather name="zap" size={20} color={colors.glow.DEFAULT} />
        </View>
      ) : null}
      <View>
        <AppText weight="extrabold" className={`text-lg ${light ? "text-white" : "text-ink"}`}>
          elecon
          <AppText weight="extrabold" className={`text-lg ${light ? "text-glow" : "text-primary"}`}>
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
