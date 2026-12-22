import { Feather } from "@expo/vector-icons";
import { useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, ScrollView, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cycleTiming, cycleTitle, type BillingCycle } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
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
  const timing = cycleTiming(selected, today);

  function showMenu() {
    trigger.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) setAnchor({ x, y, width, height });
    });
  }

  const closeMenu = () => setAnchor(undefined);

  return (
    <View className="gap-2">
      <AppText weight="bold">Billing cycle</AppText>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={`Billing cycle, ${label}, ${timing}`}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={showMenu}
        className="flex-row items-center gap-3 rounded-field border border-line bg-white px-4 py-3 active:bg-surface"
      >
        <Feather name="calendar" size={18} color={colors.primary.DEFAULT} />
        <View className="flex-1">
          <AppText weight="bold" className="text-sm text-ink">{label}</AppText>
          <AppText className="text-xs text-muted">{timing}</AppText>
        </View>
        <Feather name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
      </Pressable>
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
