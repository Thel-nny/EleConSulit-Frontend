import { ActivityIndicator, View } from "react-native";
import { StatusCard } from "../../components/dashboard/JoinStatus";
import { WhenRead } from "../../components/dashboard/ReadingCard";
import { AppText } from "../../components/ui/AppText";
import { Screen } from "../../components/ui/Screen";
import { SubmeterModel } from "../../components/ui/SubmeterModel";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import { FormatKwh, type Reading } from "../../lib/TenantDashboard";
import { useTenantHome } from "../../lib/useTenantHome";

const SOURCE: Record<string, string> = {
  DEVICE: "Meter camera",
  FALLBACK_PHOTO: "Landlord's photo",
  MANUAL: "Entered by landlord",
};

/** The latest checked reading, drawn on the submeter, and the readings before it. */
export default function TenantReadings() {
  const home = useTenantHome();
  const readings = (home.readings.data?.readings ?? []).filter((r) => r.reading_kwh !== null).slice(0, 15);
  const latest = readings[0];

  return (
    <Screen back hero={{ eyebrow: home.unit ? `${home.unit.name} meter` : "Your meter", title: "Meter readings" }}>
      {home.readings.isPending || home.units.isPending ? (
        <View className="items-center py-12">
          <ActivityIndicator color={colors.primary.DEFAULT} />
        </View>
      ) : home.readings.isError ? (
        <StatusCard
          icon="alert-circle"
          tone="warm"
          title="Couldn't load your readings"
          body={errorMessage(home.readings.error)}
          action={{ label: "Try again", onPress: () => void home.readings.refetch() }}
        />
      ) : !latest ? (
        <StatusCard icon="camera" title="No readings yet" body="The meter camera takes a reading every morning." />
      ) : (
        <View className="gap-4">
          <View className="items-center gap-4 rounded-card border border-line bg-white p-5">
            <SubmeterModel
              width={170}
              reading={Number(latest.reading_kwh).toFixed(1).padStart(6, "0").slice(-6)}
              label={`Meter showing ${FormatKwh(Number(latest.reading_kwh))} kilowatt-hours`}
            />
            <View className="items-center gap-1">
              <AppText weight="extrabold" className="text-[28px] text-ink">
                {FormatKwh(Number(latest.reading_kwh))} kWh
              </AppText>
              <AppText className="text-sm text-muted">
                {WhenRead(latest.captured_at)} · {SOURCE[latest.source] ?? latest.source}
              </AppText>
            </View>
            {home.summary.data?.has_pending_review ? (
              <AppText className="rounded-field bg-peach-soft px-3 py-2.5 text-[13px] leading-[19px] text-ink">
                A newer reading is being checked. It won&apos;t count toward a bill until it&apos;s confirmed.
              </AppText>
            ) : null}
          </View>

          <AppText weight="extrabold" className="text-lg text-ink">
            Earlier readings
          </AppText>
          <View className="rounded-card border border-line bg-white px-5 py-1">
            {readings.slice(1).map((r, i) => (
              <Row key={r.id} reading={r} newer={readings[i]} first={i === 0} />
            ))}
          </View>
          <AppText className="text-[13px] leading-[19px] text-muted">
            Only readings that passed the checks are shown. If one looks wrong, tell your landlord.
          </AppText>
        </View>
      )}
    </Screen>
  );
}

/** One reading, and how much was used between it and the next one. */
function Row({ reading, newer, first }: { reading: Reading; newer: Reading; first: boolean }) {
  const used = Number(newer.reading_kwh) - Number(reading.reading_kwh);
  return (
    <View className={`flex-row justify-between py-3 ${first ? "" : "border-t border-line"}`}>
      <AppText className="text-sm text-muted">{WhenRead(reading.captured_at)}</AppText>
      <AppText className="text-sm text-muted">
        <AppText weight="bold" className="text-sm text-ink">
          {FormatKwh(Number(reading.reading_kwh))}
        </AppText>
        {used >= 0 ? `  ·  +${FormatKwh(used)} after` : ""}
      </AppText>
    </View>
  );
}
