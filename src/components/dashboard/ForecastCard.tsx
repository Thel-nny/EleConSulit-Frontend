import { Feather } from "@expo/vector-icons";
import { View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/colors";
import { FormatPeso, type Bill } from "../../lib/TenantBills";
import type { Forecast, Usage } from "../../lib/TenantDashboard";
import { AppText } from "../ui/AppText";

/**
 * This period's estimated bill as a range (never one final amount), where it sits
 * against the last bill, and usage compared with the same point last period.
 */
export function ForecastCard({ forecast, usage, lastBill }: { forecast: Forecast; usage?: Usage; lastBill?: Bill }) {
  const ready = forecast.status === "ready" && forecast.lower_php && forecast.upper_php && forecast.mean_php;

  return (
    <View className="gap-3 overflow-hidden rounded-card bg-primary-dark p-5">
      <Svg width="100%" height="100%" style={{ position: "absolute", top: 0, left: 0 }} pointerEvents="none">
        <Defs>
          <RadialGradient id="forecastLight" cx="85%" cy="0%" r="75%">
            <Stop offset="0" stopColor="#0E6B72" />
            <Stop offset="1" stopColor={colors.primary.dark} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#forecastLight)" />
      </Svg>

      <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-glow">
        This period&apos;s estimate
      </AppText>

      {ready ? (
        <>
          <AppText weight="extrabold" className="text-[28px] leading-[34px] text-white">
            {FormatPeso(forecast.lower_php!)} – {FormatPeso(forecast.upper_php!)}
          </AppText>
          <AppText className="text-sm text-glow-soft">
            Most likely about{" "}
            <AppText weight="bold" className="text-sm text-white">
              {FormatPeso(forecast.mean_php!)}
            </AppText>
          </AppText>
          <RangeBar forecast={forecast} lastTotal={lastBill ? Number(lastBill.total_amount) : null} />
        </>
      ) : (
        <>
          <AppText weight="extrabold" className="text-2xl text-white">
            Estimate coming soon
          </AppText>
          <AppText className="text-sm leading-5 text-glow-soft">
            We need a few more days of readings before we can estimate this period&apos;s bill.
          </AppText>
        </>
      )}

      <Comparison usage={usage} />

      <AppText className="text-xs leading-[17px] text-glow">
        An estimate from your usage so far. Your bill uses the meter reading at the end of the period.
      </AppText>
    </View>
  );
}

/** The likely range on a track, the most likely amount, and last bill's total for scale. */
function RangeBar({ forecast, lastTotal }: { forecast: Forecast; lastTotal: number | null }) {
  const low = Number(forecast.lower_php);
  const high = Number(forecast.upper_php);
  const mean = Number(forecast.mean_php);
  const min = Math.min(low, lastTotal ?? low) * 0.85;
  const max = Math.max(high, lastTotal ?? high) * 1.1;
  const at = (v: number) => `${((v - min) / (max - min)) * 100}%` as const;

  return (
    <View className="gap-1.5" accessible accessibilityLabel={`Likely between ${FormatPeso(low)} and ${FormatPeso(high)}`}>
      <View className="h-7">
        <View className="absolute left-0 right-0 top-2.5 h-2 rounded bg-white/10" />
        <View
          className="absolute top-2.5 h-2 rounded bg-accent"
          style={{ left: at(low), width: `${((high - low) / (max - min)) * 100}%` }}
        />
        <View className="absolute top-1 h-5 w-1 rounded-sm" style={{ left: at(mean), marginLeft: -2, backgroundColor: "#8FF3FF" }} />
        {lastTotal !== null ? (
          <View className="absolute top-[7px] h-3.5 w-0.5 bg-glow" style={{ left: at(lastTotal), marginLeft: -1 }} />
        ) : null}
      </View>
      {lastTotal !== null ? (
        <AppText className="text-xs text-glow">│ Last bill {FormatPeso(lastTotal)}</AppText>
      ) : null}
    </View>
  );
}

function Comparison({ usage }: { usage?: Usage }) {
  if (!usage || usage.usedKwh === null || !usage.lastPeriodSoFarKwh) return null;
  const change = Math.round((usage.usedKwh / usage.lastPeriodSoFarKwh - 1) * 100);
  const text =
    Math.abs(change) < 3
      ? "About the same as this point last period"
      : `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than this point last period`;
  return (
    <View className="flex-row items-center gap-2.5 rounded-field bg-white/10 px-3 py-2.5">
      <Feather
        name={change > 2 ? "trending-up" : change < -2 ? "trending-down" : "minus"}
        size={18}
        color={change > 2 ? colors.peach.DEFAULT : colors.glow.DEFAULT}
      />
      <AppText weight="semibold" className="flex-1 text-[13px] leading-[18px] text-white">
        {text}
      </AppText>
    </View>
  );
}
