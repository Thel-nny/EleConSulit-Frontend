import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { LiveWire } from "../../components/ui/LiveWire";
import { Logo } from "../../components/ui/Logo";
import { Rise } from "../../components/ui/Rise";
import { RoleCard } from "../../components/ui/RoleCard";
import { SUBMETER_BOTTOM_Y, SUBMETER_TERMINALS_X, SUBMETER_VIEW, SubmeterModel } from "../../components/ui/SubmeterModel";
import { colors } from "../../lib/colors";

const SCENE = 470;
const WIRE_DARK = "#1B2224";
const WIRE_RED = "#8E2F25";


export default function WelcomeScreen() {
  const { width: w, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const top = insets.top;

  const mW = w < 380 ? 180 : 200;
  const k = mW / SUBMETER_VIEW.width;
  const mL = w - mW * 0.81;
  const mT = top + 70;
  const [x1, x2, x3, x4] = SUBMETER_TERMINALS_X.map((x) => mL + x * k);
  const base = mT + (SUBMETER_BOTTOM_Y - 4) * k; // the wires go in through the cover's slots

  const wires = [
    // Supply in from the left: down under the meter, then up into terminals 1 and 2.
    { d: `M-10 ${mT + 230} C110 ${mT + 230} 150 ${mT + 340} ${x1 - 35} ${mT + 340} C${x1 - 13} ${mT + 340} ${x1} ${mT + 325} ${x1} ${base}`, color: WIRE_DARK },
    { d: `M-10 ${mT + 248} C100 ${mT + 248} 150 ${mT + 358} ${x2 - 46} ${mT + 358} C${x2 - 16} ${mT + 358} ${x2} ${mT + 334} ${x2} ${base}`, color: WIRE_RED },
    // Out from terminals 3 and 4, off the right edge toward the rooms.
    { d: `M${x3} ${base} C${x3} ${mT + 350} ${x3 + 19} ${mT + 400} ${w + 10} ${mT + 450}`, color: WIRE_DARK },
    { d: `M${x4} ${base - 4} C${x4} ${mT + 310} ${x4 + 11} ${mT + 330} ${w + 10} ${mT + 340}`, color: WIRE_RED },
  ];
  const sceneH = mT + 470;

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerStyle={{ flexGrow: 1 }} bounces={false} showsVerticalScrollIndicator={false}>
      <StatusBar style="dark" />
      <View style={{ minHeight: screenH, paddingBottom: insets.bottom + 24 }}>
        <Svg width={w} height={sceneH} style={{ position: "absolute", top: 0, left: 0 }} pointerEvents="none">
          <Defs>
            <RadialGradient id="meterGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.accent.DEFAULT} stopOpacity={0.35} />
              <Stop offset="1" stopColor={colors.accent.DEFAULT} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={w + 70} cy={top + 90} r={210} fill="url(#meterGlow)" />
          {wires.map((wire) => (
            <LiveWire key={wire.d} d={wire.d} color={wire.color} />
          ))}
        </Svg>

        <View pointerEvents="none" style={{ position: "absolute", top: mT, left: mL }}>
          <SubmeterModel width={mW} label="An EleConSulit room submeter" />
        </View>

        <View style={{ position: "absolute", top: top + 20, left: 24 }}>
          <Logo showTile={false} />
        </View>
        <View style={{ position: "absolute", top: top + 84, left: 24, width: Math.min(205, mL - 30) }} className="gap-3">
          <Rise>
            <AppText weight="extrabold" className="text-[34px] leading-[38px] text-ink" style={{ letterSpacing: -0.8 }} accessibilityRole="header">
              Every kilowatt, counted.
            </AppText>
          </Rise>
          <Rise delay={100}>
            <AppText className="text-sm leading-5 text-muted">A smart submeter in every room of your boarding house.</AppText>
          </Rise>
        </View>
        <View style={{ position: "absolute", top: top + 284, left: 24 }} className="flex-row items-center gap-1.5" accessible={false}>
          <View className="h-[7px] w-[7px] rounded-full bg-primary" />
          <AppText weight="extrabold" className="text-[10px] tracking-[1px] text-primary">
            230V SUPPLY → METER
          </AppText>
        </View>

        <View className="gap-3 px-6" style={{ marginTop: top + SCENE, maxWidth: 348 }}>
          <Rise delay={250}>
            <AppText weight="extrabold" className="mb-0.5 text-xl text-ink" accessibilityRole="header">
              Get started
            </AppText>
          </Rise>
          <Rise delay={330}>
            <RoleCard title="Tenant" description="Find my room's submeter" onPress={() => router.push("/join")} />
          </Rise>
          <Rise delay={410}>
            <RoleCard title="Landlord" description="Meter and bill my rooms" onPress={() => router.push("/landlord-signup")} />
          </Rise>
        </View>

        <View className="mt-auto px-6 pt-8">
          <Rise delay={500}>
            <Button title="Log in" onPress={() => router.push("/login")} />
          </Rise>
        </View>
      </View>
    </ScrollView>
  );
}
