import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../lib/colors";
import { EnergyHeader, type HeroProps } from "./EnergyHeader";

type Props = {
  children: ReactNode;
  /** The dark green energy header with title (see EnergyHeader). */
  hero?: HeroProps;
  /** ← button: inside the hero, or at the top when there is none. */
  back?: boolean;
  /** Where ← goes when there is no screen to go back to (opened from a link). */
  backTo?: "/welcome" | "/join";
  /** Pinned to the bottom, above the keyboard (e.g. "Create account"). */
  footer?: ReactNode;
};

/**
 * Page wrapper for every screen: safe area (notch, home bar), cream background,
 * scrolling for small phones, and keeps inputs and the footer above the keyboard.
 */
export function Screen({ children, hero, back, backTo = "/welcome", footer }: Props) {
  const insets = useSafeAreaInsets();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(backTo);
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: hero ? 0 : insets.top + 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {hero ? <EnergyHeader {...hero} onBack={back ? goBack : undefined} /> : null}
        <View className="flex-1 px-6 pb-6">
          {back && !hero ? (
            <Pressable
              onPress={goBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
              className="mb-4 h-11 w-11 items-center justify-center rounded-full border border-line bg-white active:bg-surface"
            >
              <Feather name="arrow-left" size={20} color={colors.ink} />
            </Pressable>
          ) : null}
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View className="gap-3 bg-surface px-6 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
