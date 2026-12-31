import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, View } from "react-native";
import { type BillingCycle, type CycleStage, cycleTitle, formatRate, shortDay } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import { plural } from "../../lib/landlordDashboard";
import { AppText } from "../ui/AppText";
import { TealGradient } from "../landlord-home/TealGradient";

type Props = {
  cycle: BillingCycle;
  stage: CycleStage;
  onPress: () => void;
  onClose: () => void;
  closing?: boolean;
};


// landlord --> will see 14 + 2 increase for the utility bills, and will be able to close the cycle and start the next one.

// landlord --> will not look at 14 pesos and immediately input 16 pesos and that is the kwh 


function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View className="flex-1 gap-1">
      <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-glow">
        {label}
      </AppText>
      <AppText weight="extrabold" className="text-lg text-white">
        {value}
      </AppText>
      {note ? <AppText className="text-xs text-glow">{note}</AppText> : null}
    </View>
  );
}

/** The big card for the cycle that is collecting readings now. */
export function CurrentCycleCard({ cycle, stage, onPress, onClose, closing }: Props) {
  const canClose = stage === "READY_TO_CLOSE";
  const rateNote =
    cycle.rate_source === "main_bill"
      ? "From your main bill"
      : cycle.rate_source === "utility_rate"
        ? `${cycle.provider} rate`
        : `Waiting for the admin to set ${cycle.provider}'s rate`;

  return (
    <View className="overflow-hidden rounded-[28px] bg-primary-dark">
      <TealGradient id="current-cycle" dots />

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Current billing cycle, ${cycleTitle(cycle)}. Open`}
        className="gap-3 px-5 pb-5 pt-5 active:opacity-90"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="h-3.5 w-3.5 items-center justify-center rounded-full bg-glow/40">
              <View className="h-2 w-2 rounded-full bg-glow" />
            </View>
            <AppText weight="bold" className="text-xs uppercase tracking-[1.8px] text-glow">
              Current billing cycle
            </AppText>
          </View>
          <Feather name="chevron-right" size={20} color={colors.white} />
        </View>

        <AppText weight="extrabold" className="text-[28px] leading-[34px] text-white">
          {cycleTitle(cycle)}
        </AppText>
        <AppText className="text-[15px] leading-[21px] text-glow">
          {canClose
            ? "The cutoff date has passed. Close this cycle to start billing."
            : "Meter readings are being collected until the cutoff date."}
        </AppText>

        <View className="mt-2 flex-row border-t border-white/15 pt-4">
          <Stat label="Electricity rate" value={formatRate(cycle.rate_per_kwh)} note={rateNote} />
          <View className="mx-4 w-px bg-white/15" />
          <Stat label="Rooms included" value={plural(cycle.rooms_included, "room")} />
        </View>
      </Pressable>

      <Pressable
        onPress={onClose}
        disabled={!canClose || closing}
        accessibilityRole="button"
        accessibilityLabel={canClose ? "Close cycle and start next" : `Can close after ${shortDay(cycle.end_date)}`}
        accessibilityState={{ disabled: !canClose, busy: !!closing }}
        className="flex-row items-center justify-center gap-2 bg-black/15 py-4 active:bg-black/25"
      >
        {closing ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Feather name={canClose ? "check" : "clock"} size={17} color={canClose ? colors.white : colors.glow.DEFAULT} />
        )}
        <AppText weight="bold" className={`text-[15px] ${canClose ? "text-white" : "text-glow"}`}>
          {canClose ? "Close cycle & start next" : `Can close after ${shortDay(cycle.end_date)}`}
        </AppText>
      </Pressable>
    </View>
  );
}

/** Shown when the property has no cycle running yet. */
export function NoCycleCard({ onPrepare, preparing, cutoffDay }: { onPrepare: () => void; preparing?: boolean; cutoffDay: number | null }) {
  return (
    <View className="gap-3 overflow-hidden rounded-[28px] bg-primary-dark px-5 py-6">
      <TealGradient id="no-cycle" dots />
      <AppText weight="bold" className="text-xs uppercase tracking-[1.8px] text-glow">
        No cycle running
      </AppText>
      <AppText className="text-[15px] leading-[21px] text-glow">
        {cutoffDay
          ? `Start the first cycle. Its dates follow your cutoff day (${cutoffDay}) and its rate follows your provider.`
          : "Set this property's cutoff day first, using the bolt button above."}
      </AppText>
      {cutoffDay ? (
        <Pressable
          onPress={onPrepare}
          disabled={preparing}
          accessibilityRole="button"
          accessibilityLabel="Start the first billing cycle"
          className="mt-1 h-12 flex-row items-center justify-center gap-2 self-start rounded-full bg-white px-5 active:bg-primary-tint"
        >
          {preparing ? <ActivityIndicator color={colors.ink} /> : <Feather name="play" size={16} color={colors.ink} />}
          <AppText weight="bold" className="text-[15px] text-ink">
            Start first cycle
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
