import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCycleRate } from "../../lib/useCycleRate";
import { useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, ScrollView, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cycleStage, cycleTiming, cycleTitle, formatRate, type BillingCycle } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import { plural } from "../../lib/landlordDashboard";
import { TealGradient } from "../landlord-home/TealGradient";
import { AppText } from "../ui/AppText";

const VISIBLE_ROWS = 5;
const ROW_HEIGHT = 56;
const MENU_GAP = 4;
const SCROLL_HINT_HEIGHT = 32;

type Rect = { x: number; y: number; width: number; height: number };

type Props = {
  cycles: BillingCycle[];
  selected: BillingCycle;
  today: string;
  disabled: boolean;
  onSelect: (id: string) => void;
};

export function CyclePicker({ cycles, selected, today, disabled, onSelect }: Props) {
  const trigger = useRef<ComponentRef<typeof Pressable>>(null);
  const [anchor, setAnchor] = useState<Rect>();
  const open = !!anchor && !disabled;
  const label = cycleTitle(selected);
  const rate = useCycleRate(selected.id);
  const timing = cycleTiming(selected, today);

  const description = selected.bills_total > 0
    ? `${selected.bills_paid} of ${selected.bills_total} bills paid.`
    : {
          SCHEDULED: "Billing opens on the first day of this cycle.",
          CURRENT: "Meter readings are being collected until the cutoff date.",
          READY_TO_CLOSE: "The cutoff has passed. Review readings and prepare any remaining bills.",
          AWAITING_BILL: "Waiting for the main electricity bill.",
          COLLECTING: "No bills issued yet.",
          COMPLETED: "All bills for this cycle have been paid.",
        }[cycleStage(selected, today)];

  function showMenu() {
    trigger.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) setAnchor({ x, y, width, height });
    });
  }

  const closeMenu = () => setAnchor(undefined);

  return (
    <View className="overflow-hidden rounded-card bg-primary-dark p-5">
      <TealGradient id="billing-picker" />
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityHint="Choose another billing cycle"
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={showMenu}
        className="gap-3 pb-3 active:opacity-90"
      >
        <View className="flex-row items-center gap-2">
          <AppText weight="extrabold" className="flex-1 text-[11px] uppercase tracking-[1.2px] text-glow-soft">
            {timing} billing cycle
          </AppText>
          <Feather name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.glow.soft} />
        </View>
        <AppText weight="extrabold" className="text-[25px] leading-8 text-white">{label}</AppText>
        <AppText className="text-sm leading-5 text-glow-soft">{description}</AppText>
      </Pressable>
      <View className="flex-row gap-3 border-t border-white/15 pt-3">
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Set the landlord rate for this cycle"
          disabled={disabled}
          onPress={() => router.push({
            pathname: "/landlord/landlord-billing/rate",
            params: { propertyId: selected.property_id, cycleId: selected.id },
          })}
          className="flex-1 gap-1 active:opacity-70"
        >
          <View className="flex-row items-center gap-1">
            <AppText weight="bold" className="shrink text-[10px] uppercase tracking-[1px] text-glow">Electricity rate</AppText>
            <Feather name="edit-2" size={12} color={colors.glow.soft} />
          </View>
          <AppText weight="extrabold" className="text-base text-white">
            {rate.data ? formatRate(rate.data) : "Set rate"}
          </AppText>
        </Pressable>
        <View className="w-px bg-white/15" />
        <View className="flex-1 gap-1">
          <AppText weight="bold" className="text-[10px] uppercase tracking-[1px] text-glow">
            {selected.bills_total > 0 ? "Rooms billed" : "Rooms included"}
          </AppText>
          <AppText weight="extrabold" className="text-base text-white">{plural(selected.rooms_included, "room")}</AppText>
        </View>
      </View>
      {open && anchor ? (
        <CycleMenu
          anchor={anchor}
          cycles={cycles}
          selected={selected}
          today={today}
          onClose={closeMenu}
          onSelect={(id) => {
            closeMenu();
            onSelect(id);
          }}
        />
      ) : null}
    </View>
  );
}

function CycleMenu({ anchor, cycles, selected, today, onClose, onSelect }: Omit<Props, "disabled"> & {
  anchor: Rect;
  onClose: () => void;
}) {
  const overlay = useRef<ComponentRef<typeof View>>(null);
  const [bounds, setBounds] = useState<Rect>();
  const insets = useSafeAreaInsets();
  const showScrollHint = cycles.length > VISIBLE_ROWS;
  const hintHeight = showScrollHint ? SCROLL_HINT_HEIGHT : 0;
  const desiredHeight = Math.min(cycles.length, VISIBLE_ROWS) * ROW_HEIGHT + hintHeight + 2;

  function measureOverlay(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    overlay.current?.measureInWindow((x, y) => setBounds({ x, y, width, height }));
  }

  let position;
  if (bounds) {
    const anchorTop = anchor.y - bounds.y;
    const belowTop = anchorTop + anchor.height + MENU_GAP;
    const below = bounds.height - insets.bottom - belowTop;
    const above = anchorTop - insets.top - MENU_GAP;
    const openAbove = below < desiredHeight && above > below;
    const maxHeight = Math.max(0, Math.min(desiredHeight, openAbove ? above : below));
    const width = Math.min(anchor.width, bounds.width);
    position = {
      left: Math.max(0, Math.min(anchor.x - bounds.x, bounds.width - width)),
      width,
      maxHeight,
      ...(openAbove ? { bottom: bounds.height - anchorTop + MENU_GAP } : { top: belowTop }),
    };
  }

  return (
    <Modal transparent statusBarTranslucent onRequestClose={onClose}>
      <View ref={overlay} collapsable={false} className="flex-1" onLayout={measureOverlay}>
        <Pressable
          className="absolute inset-0 bg-black/40"
          accessibilityRole="button"
          accessibilityLabel="Close billing cycle dropdown"
          onPress={onClose}
        />
        {position ? (
          <View style={position} className="absolute overflow-hidden rounded-field border border-line bg-white">
          <ScrollView
            style={{ maxHeight: Math.max(0, position.maxHeight - hintHeight - 2) }}
            persistentScrollbar={showScrollHint}
          >
            {cycles.map((cycle, index) => {
              const active = cycle.id === selected.id;
              const title = cycleTitle(cycle);
              const group = cycleTiming(cycle, today);
              return (
                <Pressable
                  key={cycle.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${title}, ${group}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelect(cycle.id)}
                  style={{ minHeight: ROW_HEIGHT }}
                  className={`flex-row items-center gap-3 px-4 py-2 ${index ? "border-t border-line" : ""} ${active ? "bg-primary-tint" : "active:bg-surface"}`}
                >
                  <View className="flex-1">
                    <AppText weight={active ? "bold" : "semibold"} className="text-sm text-ink">{title}</AppText>
                    <AppText className="text-xs text-muted">{group}</AppText>
                  </View>
                  {active ? <Feather name="check" size={18} color={colors.primary.DEFAULT} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
          {showScrollHint ? (
            <View
              style={{ height: SCROLL_HINT_HEIGHT }}
              className="flex-row items-center justify-center gap-2 border-t border-line bg-surface"
            >
              <Feather name="chevrons-down" size={14} color={colors.muted} />
              <AppText className="text-xs text-muted">Scroll to see all cycles</AppText>
            </View>
          ) : null}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
