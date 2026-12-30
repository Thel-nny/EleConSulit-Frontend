import { View } from "react-native";
import { plural } from "../../lib/landlordDashboard";
import { AppText } from "../ui/AppText";
import { TealGradient } from "./TealGradient";

type Props = {
  propertyCount: number;
  roomCount: number;
  kwh: number | null;
  periodLabel: string;
  usageLabel: string;
};

export function PropertyOverviewCard({ propertyCount, roomCount, kwh, periodLabel, usageLabel }: Props) {
  return (
    <View className="overflow-hidden rounded-[30px] bg-primary-dark px-[18px] pb-[45px] pt-[19px]">
      <TealGradient id="overview" />
      <View className="flex-row flex-wrap items-center justify-between gap-1">
        <AppText weight="extrabold" className="text-[10px] uppercase tracking-[1.3px] text-glow-soft">
          Property overview
        </AppText>
        <View className="rounded-full bg-white/10 px-3 py-1">
          <AppText weight="bold" className="text-[12px] text-glow-soft">
            {plural(propertyCount, "property", "properties")}
          </AppText>
        </View>
      </View>
      <AppText weight="extrabold" className="mb-[20px] mt-[14px] text-[24px] leading-[32px] text-white">
        {plural(roomCount, "Room")}
      </AppText>
      <View className="min-h-[127px] rounded-[17px] bg-surface p-[16px]">
        <View className="flex-row flex-wrap items-center justify-between gap-1">
          <AppText weight="bold" className="text-[10px] uppercase tracking-[1.2px] text-body">{usageLabel}</AppText>
          <AppText weight="medium" className="text-[11px] text-body">{periodLabel}</AppText>
        </View>
        <AppText weight="extrabold" numberOfLines={1} adjustsFontSizeToFit className="mt-2 text-center text-[52px] tracking-[2px] text-ink">
          {kwh === null ? "—" : kwh.toFixed(1)}
          <AppText weight="bold" className="text-[16px] tracking-normal text-muted">  kWh</AppText>
        </AppText>
      </View>
    </View>
  );
}
