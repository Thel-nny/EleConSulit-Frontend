import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../../lib/colors";
import { FormatKwh, ManilaDayOf, ManilaTime, ShortDay, type UnitSummary } from "../../lib/TenantDashboard";
import { ManilaToday } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { SubmeterModel } from "../ui/SubmeterModel";

/** The meter's latest checked reading, how fresh it is, and a way to see more. */
export function ReadingCard({ summary, onOpen }: { summary: UnitSummary; onOpen: () => void }) {
  const kwh = summary.cumulative_kwh !== null ? Number(summary.cumulative_kwh) : null;
  const status = ReadingChip(summary);

  return (
    <View className="gap-3 rounded-card border border-line bg-white p-5">
      <View className="flex-row items-center justify-between">
        <AppText weight="extrabold" className="text-lg text-ink">
          Latest reading
        </AppText>
        <View className={`rounded-full px-3 py-1 ${status.box}`}>
          <AppText weight="bold" className={`text-xs ${status.text}`}>
            {status.label}
          </AppText>
        </View>
      </View>

      <View className="flex-row items-center gap-4">
        <SubmeterModel width={64} reading={kwh !== null ? kwh.toFixed(1).padStart(6, "0").slice(-6) : "----.-"} />
        <View className="flex-1 gap-1">
          <AppText weight="extrabold" className="text-[22px] text-ink">
            {kwh !== null ? `${FormatKwh(kwh)} kWh` : "No reading yet"}
          </AppText>
          {summary.reading_at ? (
            <AppText className="text-[13px] text-muted">{WhenRead(summary.reading_at)}</AppText>
          ) : null}
          {summary.consumption_today_kwh !== null ? (
            <AppText className="text-[13px] text-muted">
              +{FormatKwh(Number(summary.consumption_today_kwh))} kWh today
            </AppText>
          ) : null}
        </View>
      </View>

      {summary.has_pending_review ? (
        <AppText className="rounded-field bg-peach-soft px-3 py-2.5 text-[13px] leading-[19px] text-ink">
          A newer reading is being checked. It won&apos;t count toward a bill until it&apos;s confirmed.
        </AppText>
      ) : null}

      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        className="min-h-11 flex-row items-center justify-between border-t border-line pt-2.5"
      >
        <AppText weight="bold" className="text-sm text-primary">
          See your readings
        </AppText>
        <Feather name="chevron-right" size={18} color={colors.primary.DEFAULT} />
      </Pressable>
    </View>
  );
}

export function WhenRead(iso: string): string {
  const day = ManilaDayOf(iso);
  const today = ManilaToday();
  return `${day === today ? "Today" : ShortDay(day)}, ${ManilaTime(iso)}`;
}

function ReadingChip(summary: UnitSummary): { label: string; box: string; text: string } {
  if (summary.has_pending_review) return { label: "Being checked", box: "bg-peach-soft", text: "text-danger" };
  if (summary.reading_status === "stale") return { label: "No new reading", box: "bg-peach-soft", text: "text-danger" };
  if (summary.reading_status === "none") return { label: "Waiting", box: "bg-tile", text: "text-muted" };
  return { label: "Checked", box: "bg-accent-soft", text: "text-primary" };
}
