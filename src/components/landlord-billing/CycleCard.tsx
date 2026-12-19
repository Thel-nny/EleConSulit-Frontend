import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import {
  type BillingCycle,
  type CycleStage,
  STAGE_LABEL,
  collectionLabel,
  cycleSubtitle,
  cycleTitle,
} from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import { AppText } from "../ui/AppText";

const BADGE: Record<CycleStage, { box: string; text: string }> = {
  CURRENT: { box: "bg-primary-tint", text: "text-primary-dark" },
  SCHEDULED: { box: "border border-line bg-white", text: "text-muted" },
  READY_TO_CLOSE: { box: "bg-peach-soft", text: "text-danger" }, //should be automatic
  AWAITING_BILL: { box: "bg-peach-soft", text: "text-danger" },
  COLLECTING: { box: "bg-accent-soft", text: "text-primary" },
  COMPLETED: { box: "bg-primary-dark", text: "text-white" },
};

type Props = { cycle: BillingCycle; stage: CycleStage; onPress: () => void };

/** One row of "All cycles". */
export function CycleCard({ cycle, stage, onPress }: Props) {
  const live = stage === "CURRENT" || stage === "READY_TO_CLOSE";
  const badge = BADGE[stage];
  const title = cycleTitle(cycle);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${STAGE_LABEL[stage]}, ${collectionLabel(cycle, stage)}`}
      className="gap-4 rounded-card border border-line bg-white p-4 active:bg-surface"
    >
      <View className="flex-row items-center gap-3.5">
        <View
          className={`h-[52px] w-[52px] items-center justify-center rounded-field ${live ? "bg-primary-dark" : "bg-accent-soft"}`}
        >
          <Feather name="file-text" size={20} color={live ? colors.white : colors.primary.DEFAULT} />
        </View>
        <View className="flex-1 gap-0.5">
          <AppText weight="extrabold" className="text-lg text-ink">
            {title}
          </AppText>
          <AppText className="text-[13px] text-muted">{cycleSubtitle(cycle, stage)}</AppText>
        </View>
        <Feather name="chevron-right" size={20} color={colors.ink} />
      </View>

      <View className="flex-row border-t border-line pt-3.5">
        <View className="flex-1 gap-1">
          <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-muted">
            Collection
          </AppText>
          <AppText weight="extrabold" className="text-[15px] text-ink">
            {collectionLabel(cycle, stage)}
          </AppText>
        </View>
        <View className="flex-1 items-start gap-1">
          <AppText weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-muted">
            Status
          </AppText>
          <View className={`rounded-full px-3.5 py-1 ${badge.box}`}>
            <AppText weight="bold" className={`text-[13px] ${badge.text}`}>
              {STAGE_LABEL[stage]}
            </AppText>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
