import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, View } from "react-native";
import { StatusCard } from "../../components/dashboard/JoinStatus";
import { AppText } from "../../components/ui/AppText";
import { IconTile } from "../../components/ui/IconTile";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { colors } from "../../lib/colors";
import { ShortDay, type Notice } from "../../lib/TenantDashboard";
import { useTenantHome } from "../../lib/useTenantHome";

/**
 * What needs the tenant's attention, worked out from their bills and meter each time
 * the screen opens. (Push notifications and their settings are CAP-116.)
 */
export default function TenantNotifications() {
  const home = useTenantHome();
  const loading = home.units.isPending || (home.unit && (home.bills.isPending || home.summary.isPending));
  const today = home.notices.filter((n) => n.day === home.today);
  const earlier = home.notices.filter((n) => n.day !== home.today);
  const urgent = home.notices.filter((n) => n.urgent).length;

  return (
    <Screen
      back
      hero={{ eyebrow: urgent > 0 ? `${urgent} need${urgent === 1 ? "s" : ""} attention` : "All caught up", title: "Notifications" }}
    >
      {loading ? (
        <View className="items-center py-12">
          <ActivityIndicator color={colors.primary.DEFAULT} />
        </View>
      ) : home.notices.length === 0 ? (
        <StatusCard icon="bell" title="Nothing new" body="Bill reminders and meter updates will show here." />
      ) : (
        <View className="gap-2.5">
          {today.length > 0 ? <Group label="Today" /> : null}
          {today.map((n, i) => (
            <NoticeCard key={n.id} notice={n} delay={i * 60} />
          ))}
          {earlier.length > 0 ? <Group label="Earlier" /> : null}
          {earlier.map((n, i) => (
            <NoticeCard key={n.id} notice={n} delay={(today.length + i) * 60} showDay />
          ))}
        </View>
      )}
    </Screen>
  );
}

function Group({ label }: { label: string }) {
  return (
    <AppText weight="bold" className="mt-2 text-[11px] uppercase tracking-[1.5px] text-muted">
      {label}
    </AppText>
  );
}

function NoticeCard({ notice, delay, showDay }: { notice: Notice; delay: number; showDay?: boolean }) {
  return (
    <Rise delay={delay}>
      <View
        className={`flex-row items-start gap-3 rounded-card border bg-white p-4 ${notice.urgent ? "border-accent" : "border-line"}`}
        accessible
        accessibilityLabel={`${notice.urgent ? "Needs attention. " : ""}${notice.title}. ${notice.body}`}
      >
        <IconTile icon={notice.icon} tone={notice.tone} size="sm" round />
        <View className="flex-1 gap-1">
          <AppText weight="extrabold" className="text-[15px] text-ink">
            {notice.title}
          </AppText>
          <AppText className="text-[13px] leading-[19px] text-body">{notice.body}</AppText>
          {showDay ? <AppText className="text-xs text-muted">{ShortDay(notice.day)}</AppText> : null}
        </View>
        {notice.urgent ? <Feather name="circle" size={10} color={colors.primary.DEFAULT} style={{ marginTop: 6 }} /> : null}
      </View>
    </Rise>
  );
}
