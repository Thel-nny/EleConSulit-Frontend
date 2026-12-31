import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../lib/colors";
import { AppText } from "./ui/AppText";

export type NavTabKey = "home" | "billing" | "messages" | "profile";

type FeatherName = ComponentProps<typeof Feather>["name"];

const LEFT: { key: NavTabKey; label: string; icon: FeatherName }[] = [
  { key: "home", label: "Home", icon: "home" },
  { key: "billing", label: "Billing", icon: "credit-card" },
];
const RIGHT: { key: NavTabKey; label: string; icon: FeatherName }[] = [
  { key: "messages", label: "Messages", icon: "message-square" },
];

const FAB = 64;

type Props = {
  active: NavTabKey | null;
  profileInitial: string;
  onTabPress: (key: NavTabKey) => void;
  /** The raised "+" in the middle. */
  onActionPress: () => void;
  actionLabel?: string;
};

type TabProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  renderIcon: (color: string) => React.ReactNode;
};

function Tab({ label, selected, onPress, renderIcon }: TabProps) {
  const color = selected ? colors.primary.DEFAULT : colors.faint;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      className="flex-1 items-center gap-1 py-1"
    >
      {renderIcon(color)}
      <AppText weight={selected ? "bold" : "medium"} style={{ color, fontSize: 13 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

/**
 * Floating pill bar with a raised action button overlapping its top edge.
 * The button sits inside this view's top padding rather than outside its bounds,
 * so it stays tappable on Android (touches outside a parent's box are dropped there).
 */
export function FloatingBottomNav({ active, profileInitial, onTabPress, onActionPress, actionLabel = "Add submeter" }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View className="bg-surface px-4" style={{ paddingTop: FAB / 2, paddingBottom: Math.max(insets.bottom, 12) }}>
      <View
        className="flex-row items-center rounded-[36px] bg-white px-2 pb-3 pt-4"
        style={{
          shadowColor: colors.primary.dark,
          shadowOpacity: 0.1,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}
      >
        {LEFT.map((t) => (
          <Tab key={t.key} label={t.label} selected={active === t.key} onPress={() => onTabPress(t.key)} renderIcon={(color) => <Feather name={t.icon} size={24} color={color} />} />
        ))}
        <View style={{ width: FAB + 20 }} />
        {RIGHT.map((t) => (
          <Tab key={t.key} label={t.label} selected={active === t.key} onPress={() => onTabPress(t.key)} renderIcon={(color) => <Feather name={t.icon} size={24} color={color} />} />
        ))}
        <Tab
          label="Profile"
          selected={active === "profile"}
          onPress={() => onTabPress("profile")}
          renderIcon={() => (
            <View
              className={`h-[30px] w-[30px] items-center justify-center rounded-full border-2 bg-primary ${
                active === "profile" ? "border-primary-dark" : "border-primary-tint"
              }`}
            >
              <AppText weight="bold" className="text-xs text-white">
                {profileInitial}
              </AppText>
            </View>
          )}
        />
      </View>

      {/* Ringed in the page color so it reads as sitting in a notch. */}
      <Pressable
        onPress={onActionPress}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
        className="absolute items-center justify-center self-center rounded-full border-[6px] border-surface bg-primary-dark active:bg-primary"
        style={{
          top: 0,
          width: FAB + 12,
          height: FAB + 12,
          shadowColor: colors.primary.dark,
          shadowOpacity: 0.25,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 6 },
          elevation: 10,
        }}
      >
        <Feather name="plus" size={30} color={colors.white} />
      </Pressable>
    </View>
  );
}
