import { Link, router } from "expo-router";
import { View } from "react-native";
import { AppText } from "../../components/ui/AppText";
import { Logo } from "../../components/ui/Logo";
import { Rise } from "../../components/ui/Rise";
import { RoleCard } from "../../components/ui/RoleCard";
import { Screen } from "../../components/ui/Screen";

/** First screen for signed-out users: pick tenant or landlord, or log in. */
export default function WelcomeScreen() {
  return (
    <Screen
      hero={{
        size: "tall",
        topLeft: <Logo tone="light" showTile={false} />,
        eyebrow: "Smart submetering",
        title: "Every kilowatt, counted fairly.",
        subtitle: "Accurate readings, clear forecasts, and stress-free billing for Iloilo rental homes.",
      }}
      footer={
        <AppText className="text-center text-xs text-faint">
          Built for safer, smarter rental living in Iloilo City.
        </AppText>
      }
    >
      <View className="gap-3">
        <Rise delay={150}>
          <AppText weight="bold" className="text-xs uppercase tracking-wider text-muted">
            How will you use eleconsulit?
          </AppText>
        </Rise>
        <Rise delay={250}>
          <RoleCard
            icon="user"
            title="I'm a tenant"
            description="See your room's usage, forecast, and bills."
            onPress={() => router.push("/join")}
          />
        </Rise>
        <Rise delay={350}>
          <RoleCard
            icon="briefcase"
            title="I'm a landlord"
            description="Manage submeters, rooms, and tenant billing."
            onPress={() => router.push("/landlord-signup")}
          />
        </Rise>
      </View>

      <Rise delay={450}>
        <View className="mt-6 flex-row justify-center">
          <AppText className="text-sm text-muted">Already have an account? </AppText>
          <Link href="/login" accessibilityRole="link">
            <AppText weight="bold" className="text-sm text-primary underline">
              Log in
            </AppText>
          </Link>
        </View>
      </Rise>
    </Screen>
  );
}
