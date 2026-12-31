import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../lib/colors";
import { DomeHeader } from "./DomeHeader";
import { EnergyHeader, type HeroProps } from "./EnergyHeader";

type Props = {
  children: ReactNode;
  hero?: HeroProps;
  dome?: { title: string; subtitle?: string };
  back?: boolean;
  backTo?: "/welcome" | "/join";
  footer?: ReactNode;
  /** Keep scrolling content below the status bar. The tab bar handles the bottom inset. */
  aboveTabs?: boolean;
};


export function Screen({ children, hero, dome, back, backTo = "/welcome", footer, aboveTabs }: Props) {
  const header = !!(hero || dome);
  const insets = useSafeAreaInsets();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(backTo);
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      style={aboveTabs ? { paddingTop: insets.top } : undefined}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: header ? 0 : (aboveTabs ? 0 : insets.top) + 12 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {dome ? <DomeHeader {...dome} onBack={back ? goBack : undefined} /> : null}
        {hero ? <EnergyHeader {...hero} topInsetApplied={aboveTabs} onBack={back ? goBack : undefined} /> : null}
        <View className={`flex-1 px-6 pb-6 ${hero ? "pt-5" : ""}`}>
          {back && !header ? (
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
        <View className="gap-3 bg-surface px-6 pt-3" style={{ paddingBottom: aboveTabs ? 16 : insets.bottom + 16 }}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
