import { View } from "react-native";
import type { Unit } from "../../lib/TenantDashboard";
import { AppText } from "../ui/AppText";
import { IconTile } from "../ui/IconTile";

/** A saving tip worked out from this week's usage. */
export function TipCard({ title, body }: { title: string; body: string }) {
  return (
    <View className="flex-row items-start gap-3 rounded-card border border-glow bg-accent-soft p-[18px]">
      <IconTile icon="zap" tone="energy" size="sm" />
      <View className="flex-1 gap-1">
        <AppText weight="extrabold" className="text-[15px] text-ink">
          {title}
        </AppText>
        <AppText className="text-[13px] leading-[19px] text-body">{body}</AppText>
      </View>
    </View>
  );
}

/** The tenant's room and property. */
export function RoomCard({ unit }: { unit: Unit }) {
  return (
    <View className="flex-row items-center gap-3 rounded-card border border-line bg-white p-4">
      <IconTile icon="home" tone="tint" />
      <View className="flex-1 gap-0.5">
        <AppText weight="extrabold" className="text-[15px] text-ink">
          {unit.name}
        </AppText>
        <AppText className="text-[13px] text-muted">{unit.property_name}</AppText>
      </View>
    </View>
  );
}
