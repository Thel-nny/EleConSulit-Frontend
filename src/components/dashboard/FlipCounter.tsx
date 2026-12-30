import { View } from "react-native";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";

/** kWh as split-flap tiles, like a flip clock: whole kWh, then the tenths on their own. */
export function FlipCounter({ kwh }: { kwh: number }) {
  const [whole, tenths] = kwh.toFixed(1).split(".");
  const digits = whole.padStart(3, "0").split("");

  return (
    <View
      className="flex-row items-start justify-center gap-3.5 rounded-[18px] border border-line bg-surface px-3 pb-3 pt-4"
      accessible
      accessibilityLabel={`${kwh.toFixed(1)} kilowatt-hours used so far`}
    >
      <View className="items-center gap-2">
        <View className="flex-row gap-1.5">
          {digits.map((digit, i) => (
            <Flap key={i} digit={digit} />
          ))}
        </View>
        <AppText weight="bold" className="text-[11px] tracking-[1.5px] text-muted">
          KWH
        </AppText>
      </View>
      <AppText weight="extrabold" className="text-[40px] leading-[64px] text-primary">
        .
      </AppText>
      <View className="items-center gap-2">
        <Flap digit={tenths} accent />
        <AppText weight="bold" className="text-[11px] tracking-[1.5px] text-muted">
          TENTHS
        </AppText>
      </View>
    </View>
  );
}

/** One tile: light top and bottom halves, a hinge line across the middle, pins at the sides. */
function Flap({ digit, accent }: { digit: string; accent?: boolean }) {
  return (
    <View
      className="h-16 w-[46px] overflow-visible rounded-lg"
      style={{ shadowColor: colors.ink, shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
    >
      <View className="absolute inset-0 overflow-hidden rounded-lg border border-line">
        <View className="flex-1 bg-white" />
        <View className="flex-1" style={{ backgroundColor: "#E6EEF0" }} />
      </View>
      <View className="absolute inset-0 items-center justify-center">
        <AppText weight="semibold" className={`text-[44px] leading-[52px] ${accent ? "text-primary" : "text-ink"}`}>
          {digit}
        </AppText>
      </View>
      <View className="absolute left-0 right-0 top-[31px] h-[1.5px]" style={{ backgroundColor: "rgba(1,38,45,0.3)" }} />
      <View className="absolute -left-[3px] top-[27px] h-2.5 w-1 rounded-sm bg-muted" />
      <View className="absolute -right-[3px] top-[27px] h-2.5 w-1 rounded-sm bg-muted" />
    </View>
  );
}
