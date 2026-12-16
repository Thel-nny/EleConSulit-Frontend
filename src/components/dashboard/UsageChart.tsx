import { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/colors";
import { FormatKwh, type Usage } from "../../lib/TenantDashboard";
import { AppText } from "../ui/AppText";

const PLOT_H = 168;
const BAR_W = 26;
const KNOB_R = 11;
/** A thin lightning bolt, 12 × 14, drawn inside each bar's knob. */
const BOLT = "M7.2 0.8 L2.4 7.6 H5.6 L4.6 13.2 L9.6 6 H6.4 Z";

type Bar = { key: string; label: string; kwh: number | null; soft: boolean };

/**
 * kWh per day (last 7 days) or per month (last 6): a pale pill track per bar, a
 * teal gradient fill up to the value, and a white knob with a bolt at its tip.
 */
export function UsageChart({ usage }: { usage: Usage }) {
  const [view, setView] = useState<"week" | "month">("week");
  const [width, setWidth] = useState(0);

  const bars: Bar[] =
    view === "week"
      ? usage.week.map((d) => ({ key: d.day, label: d.label, kwh: d.kwh, soft: d.isToday }))
      : usage.months.map((m) => ({ key: m.month, label: m.label, kwh: m.kwh, soft: m.isPartial }));
  const values = bars.map((b) => b.kwh).filter((v): v is number => v !== null);
  const top = NiceMax(values.length ? Math.max(...values) : 0);
  // The highest finished day or month gets the darker fill.
  const peak = Math.max(0, ...bars.filter((b) => !b.soft && b.kwh !== null).map((b) => b.kwh as number));
  const ticks = [4, 3, 2, 1, 0].map((i) => (top * i) / 4);

  const slot = width / bars.length;
  const hasData = values.length > 0;

  return (
    <View className="gap-4 rounded-card border border-line bg-white p-5">
      <View className="flex-row items-center justify-between">
        <View className="gap-0.5">
          <AppText weight="extrabold" className="text-lg text-ink">
            Your usage
          </AppText>
          <AppText className="text-xs text-muted">
            {view === "week" ? "kWh per day · last 7 days" : "kWh per month · last 6 months"}
          </AppText>
        </View>
        <View className="flex-row gap-1.5" accessibilityRole="radiogroup">
          <Toggle label="W" description="Last 7 days" on={view === "week"} onPress={() => setView("week")} />
          <Toggle label="M" description="Last 6 months" on={view === "month"} onPress={() => setView("month")} />
        </View>
      </View>

      <View className="flex-row gap-2.5" accessible accessibilityLabel={Describe(bars, view)}>
        <View className="justify-between pb-6" style={{ height: PLOT_H + 24 }}>
          {ticks.map((t) => (
            <AppText key={t} className="text-right text-[11px] leading-3 text-muted" style={{ minWidth: 22 }}>
              {t % 1 === 0 ? String(t) : t.toFixed(1)}
            </AppText>
          ))}
        </View>
        <View className="flex-1" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 ? (
            <Svg width={width} height={PLOT_H}>
              <Defs>
                <LinearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.primary.DEFAULT} />
                  <Stop offset="1" stopColor={colors.accent.DEFAULT} />
                </LinearGradient>
                <LinearGradient id="barPeak" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.primary.dark} />
                  <Stop offset="1" stopColor={colors.primary.DEFAULT} />
                </LinearGradient>
                <LinearGradient id="barSoft" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.accent.DEFAULT} />
                  <Stop offset="1" stopColor={colors.glow.DEFAULT} />
                </LinearGradient>
              </Defs>
              {bars.map((bar, i) => {
                const x = i * slot + (slot - BAR_W) / 2;
                const filled = bar.kwh === null || top === 0 ? 0 : Math.max(KNOB_R * 2 + 6, (bar.kwh / top) * PLOT_H);
                const y = PLOT_H - filled;
                const fill = bar.soft ? "url(#barSoft)" : bar.kwh === peak && peak > 0 ? "url(#barPeak)" : "url(#barFill)";
                return (
                  <G key={bar.key}>
                    <Rect x={x} y={0} width={BAR_W} height={PLOT_H} rx={BAR_W / 2} fill={colors.accent.soft} />
                    {filled > 0 ? (
                      <>
                        <Rect x={x} y={y} width={BAR_W} height={filled} rx={BAR_W / 2} fill={fill} />
                        <Circle cx={x + BAR_W / 2} cy={y + KNOB_R + 2} r={KNOB_R} fill={colors.white} />
                        <Path
                          d={BOLT}
                          transform={`translate(${x + BAR_W / 2 - 6} ${y + KNOB_R + 2 - 7})`}
                          fill="none"
                          stroke={colors.primary.DEFAULT}
                          strokeWidth={1.2}
                          strokeLinejoin="round"
                        />
                      </>
                    ) : null}
                  </G>
                );
              })}
            </Svg>
          ) : (
            <View style={{ height: PLOT_H }} />
          )}
          <View className="mt-2 flex-row">
            {bars.map((bar) => (
              <AppText
                key={bar.key}
                weight={bar.soft ? "extrabold" : "semibold"}
                className={`flex-1 text-center text-[11px] leading-4 ${bar.soft ? "text-primary" : "text-muted"}`}
                numberOfLines={1}
              >
                {bar.label}
              </AppText>
            ))}
          </View>
        </View>
      </View>

      <AppText className="text-[13px] leading-[19px] text-muted">
        {!hasData
          ? "Your chart fills in as the meter camera takes a reading each day."
          : view === "week"
            ? "Today is still counting, so its bar is lighter."
            : "This month is still counting, so its bar is lighter."}
      </AppText>
    </View>
  );
}

function Toggle({ label, description, on, onPress }: { label: string; description: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={description}
      accessibilityState={{ checked: on }}
      className={`h-11 w-11 items-center justify-center rounded-full ${on ? "bg-primary" : "bg-tile"}`}
    >
      <AppText weight="extrabold" className={`text-sm ${on ? "text-white" : "text-muted"}`}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** A round top for the axis: 7.4 → 8, 176.8 → 200. */
function NiceMax(value: number): number {
  if (value <= 0) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(value)));
  for (const m of [1, 2, 2.5, 4, 5, 8, 10]) {
    if (m * step >= value) return m * step;
  }
  return 10 * step;
}

function Describe(bars: Bar[], view: "week" | "month"): string {
  const parts = bars.map((b) => `${b.label}: ${b.kwh === null ? "no reading" : `${FormatKwh(b.kwh)} kWh`}`);
  return `${view === "week" ? "kWh per day, last 7 days" : "kWh per month, last 6 months"}. ${parts.join(", ")}.`;
}
