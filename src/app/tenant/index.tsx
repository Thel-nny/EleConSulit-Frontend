import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { BillCard } from "../../components/bills/BillCard";
import { BillReceipt } from "../../components/dashboard/BillReceipt";
import { DayRoller } from "../../components/dashboard/DayRoller";
import { FlipCounter } from "../../components/dashboard/FlipCounter";
import { ForecastCard } from "../../components/dashboard/ForecastCard";
import { RoomCard, TipCard } from "../../components/dashboard/InfoCards";
import { JoinStatus, StatusCard } from "../../components/dashboard/JoinStatus";
import { ReadingCard, WhenRead } from "../../components/dashboard/ReadingCard";
import { UsageChart } from "../../components/dashboard/UsageChart";
import { Button } from "../../components/ui/Button";
import { AppText } from "../../components/ui/AppText";
import { Logo } from "../../components/ui/Logo";
import { Rise } from "../../components/ui/Rise";
import { Screen } from "../../components/ui/Screen";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import { useSession } from "../../lib/session";
import { CurrentBills, ManilaTime, ShortDay, UsageTip, type UnitSummary } from "../../lib/TenantDashboard";
import { useTenantHome } from "../../lib/useTenantHome";

/** The tenant's dashboard: bill, usage this period, estimate, meter, chart, and room. */
export default function TenantHome() {
  const { me } = useSession();
  const home = useTenantHome();
  const { unit, summary, usage, period, latestBill, stage } = home;
  const firstName = me?.display_name.split(" ")[0] ?? "";
  const tip = usage ? UsageTip(usage.week) : null;
  const olderBills = home.bills.data ? CurrentBills(home.bills.data).slice(1, 4) : [];

  return (
    <Screen
      hero={{
        topLeft: <TopBar urgent={home.hasUrgent} />,
        eyebrow: unit ? `${unit.name} · ${unit.property_name}` : "Hello",
        title: `${Greeting()}, ${firstName}`,
        subtitle: summary.data ? MeterLine(summary.data) : undefined,
      }}
    >
      {home.units.isPending ? (
        <View className="items-center py-12">
          <ActivityIndicator color={colors.primary.DEFAULT} />
        </View>
      ) : home.units.isError ? (
        <StatusCard
          icon="alert-circle"
          tone="warm"
          title="Couldn't load your room"
          body={errorMessage(home.units.error)}
          action={{ label: "Try again", onPress: () => void home.units.refetch() }}
        />
      ) : !unit ? (
        <View className="gap-4">
          <JoinStatus onJoined={() => void home.units.refetch()} />
          <Button title="Scan QR or enter room code" onPress={() => router.push("/join")} />
        </View>
      ) : (
        <View className="gap-4">
          {summary.isError || home.readings.isError || home.bills.isError ? (
            <StatusCard
              icon="wifi-off"
              tone="warm"
              title="Some of your data didn't load"
              body={errorMessage(summary.error ?? home.readings.error ?? home.bills.error)}
              action={{ label: "Try again", onPress: () => void home.refetchAll() }}
            />
          ) : null}

          <Rise delay={60}>
            {home.bills.isPending ? (
              <View className="items-center py-8">
                <ActivityIndicator color={colors.primary.DEFAULT} />
              </View>
            ) : latestBill && stage ? (
              <BillReceipt
                bill={latestBill}
                stage={stage}
                onOpen={() => router.push({ pathname: "/tenant/bills/[id]", params: { id: latestBill.id } })}
              />
            ) : (
              <StatusCard
                icon="file-text"
                title="No bill yet"
                body={`Your first bill comes after this period ends on ${ShortDay(period.end)}. It will show here.`}
              />
            )}
          </Rise>

          <Rise delay={120}>
            <View className="gap-3.5 rounded-card border border-line bg-white p-5">
              <View className="flex-row items-baseline justify-between">
                <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-muted">
                  Used so far
                </AppText>
                <AppText weight="semibold" className="text-[13px] text-muted">
                  {ShortDay(period.start)} – {ShortDay(home.today)}
                </AppText>
              </View>
              {!usage ? (
                <ActivityIndicator color={colors.primary.DEFAULT} />
              ) : usage.usedKwh !== null ? (
                <FlipCounter kwh={usage.usedKwh} />
              ) : (
                <AppText className="text-sm text-muted">No meter readings this period yet.</AppText>
              )}
              <DayRoller period={period} />
            </View>
          </Rise>

          {summary.data ? (
            <Rise delay={180}>
              <ForecastCard forecast={summary.data.forecast} usage={usage} lastBill={latestBill} />
            </Rise>
          ) : null}

          {summary.data ? (
            <Rise delay={220}>
              <ReadingCard summary={summary.data} onOpen={() => router.push("/tenant/reading")} />
            </Rise>
          ) : null}

          {usage ? (
            <Rise delay={260}>
              <UsageChart usage={usage} />
            </Rise>
          ) : null}

          {tip ? <TipCard title={tip.title} body={tip.body} /> : null}

          {olderBills.length > 0 ? (
            <View className="gap-2.5">
              <View className="flex-row items-center justify-between">
                <AppText weight="extrabold" className="text-lg text-ink">
                  Recent bills
                </AppText>
                <Pressable
                  onPress={() => router.push("/tenant/bills")}
                  accessibilityRole="link"
                  hitSlop={8}
                  className="min-h-11 justify-center"
                >
                  <AppText weight="bold" className="text-sm text-primary">
                    See all
                  </AppText>
                </Pressable>
              </View>
              {olderBills.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  onPress={() => router.push({ pathname: "/tenant/bills/[id]", params: { id: bill.id } })}
                />
              ))}
            </View>
          ) : null}

          <RoomCard unit={unit} />
        </View>
      )}
    </Screen>
  );
}

/** Wordmark on the left, notifications bell (with a dot when something needs attention) on the right. */
function TopBar({ urgent }: { urgent: boolean }) {
  return (
    <View className="flex-row items-center justify-between">
      <Logo tone="light" showTile={false} subtitle="Tenant" />
      <Pressable
        onPress={() => router.push("/tenant/notifications")}
        accessibilityRole="button"
        accessibilityLabel={urgent ? "Notifications, something needs your attention" : "Notifications"}
        className="h-11 w-11 items-center justify-center rounded-full bg-white/10 active:bg-white/20"
      >
        <Feather name="bell" size={20} color={colors.white} />
        {urgent ? (
          <View
            className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-primary-dark"
            style={{ backgroundColor: "#8FF3FF" }}
          />
        ) : null}
      </Pressable>
    </View>
  );
}

function Greeting(): string {
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" }));
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function MeterLine(summary: UnitSummary): string {
  if (!summary.reading_at) return "Waiting for the first meter reading";
  if (summary.reading_status === "stale") return `Last meter reading ${WhenRead(summary.reading_at)}`;
  return `Meter online · last read ${ManilaTime(summary.reading_at)}`;
}
