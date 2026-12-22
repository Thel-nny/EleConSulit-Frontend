import { useId } from "react";
import { Platform } from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
  TSpan,
} from "react-native-svg";
import { fonts } from "../../lib/fonts";
import { SUBMETER_QR_PATH } from "./submeterQr";

/** Drawing units. The model keeps these proportions at any `width`. */
export const SUBMETER_VIEW = { width: 220, height: 340 } as const;

/** Where the four terminal screws sit, in drawing units (for wiring wires to them). */
export const SUBMETER_TERMINALS_X = [52, 88, 124, 160] as const;
/** Bottom edge of the clear terminal cover, in drawing units. */
export const SUBMETER_BOTTOM_Y = 304;

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });

/**
 * A realistic single-phase kWh submeter (modelled on a static DIN meter): clear
 * polycarbonate cover with glare, faceplate with LCD and colour bands, pulse LED,
 * rating text, a "SCAN TO JOIN" QR sticker (how tenants join in this app), black
 * terminal block with four screws, and a clear lower terminal cover.
 * Decorative: hidden from screen readers unless `label` is given.
 */
export function SubmeterModel({ width, reading = "0142.7", label }: { width: number; reading?: string; label?: string }) {
  // Gradient ids must be unique on the screen when two meters are drawn.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name: string) => `${name}${uid}`;
  const url = (name: string) => `url(#${id(name)})`;
  const height = (width * SUBMETER_VIEW.height) / SUBMETER_VIEW.width;

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${SUBMETER_VIEW.width} ${SUBMETER_VIEW.height}`}
      accessible={!!label}
      accessibilityLabel={label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      <Defs>
        <LinearGradient id={id("body")} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3A4245" />
          <Stop offset="0.5" stopColor="#22292B" />
          <Stop offset="1" stopColor="#121617" />
        </LinearGradient>
        <LinearGradient id={id("plate")} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#E3EAEC" />
        </LinearGradient>
        <LinearGradient id={id("lcd")} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#B9E2E7" />
          <Stop offset="1" stopColor="#86BEC5" />
        </LinearGradient>
        <LinearGradient id={id("cover")} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
          <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#DDEFF3" stopOpacity={0.3} />
        </LinearGradient>
        <LinearGradient id={id("term")} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2A3133" />
          <Stop offset="1" stopColor="#07090A" />
        </LinearGradient>
        <RadialGradient id={id("screw")} cx="0.35" cy="0.3" r="0.8">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#A9B4B7" />
          <Stop offset="1" stopColor="#596468" />
        </RadialGradient>
        <RadialGradient id={id("floor")} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#01262D" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#01262D" stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* Shadow, housing depth on the right, dark housing */}
      <Ellipse cx="110" cy="328" rx="100" ry="10" fill={url("floor")} />
      <Path d="M196 16 L214 30 L214 248 L196 262 Z" fill="#14191A" />
      <Rect x="12" y="8" width="186" height="256" rx="16" fill={url("body")} />

      {/* Faceplate, colour bands, LCD */}
      <Rect x="22" y="18" width="166" height="178" rx="8" fill={url("plate")} />
      <Rect x="22" y="38" width="38" height="14" fill="#07575B" />
      <Rect x="150" y="38" width="38" height="14" fill="#66A5AD" />
      <Rect x="60" y="30" width="90" height="30" rx="3" fill="#2A3234" />
      <Rect x="63" y="33" width="84" height="24" rx="1.5" fill={url("lcd")} />
      <SvgText x="140" y="51" textAnchor="end" fontFamily={MONO} fontSize="15" fontWeight="800" fill="#06363D" opacity={0.1}>
        8888.8
      </SvgText>
      <SvgText x="140" y="51" textAnchor="end" fontFamily={MONO} fontSize="15" fontWeight="800" fill="#06363D">
        {reading}
      </SvgText>
      <SvgText x="145" y="55.5" textAnchor="end" fontFamily={MONO} fontSize="4" fontWeight="800" fill="#06363D">
        kWh
      </SvgText>

      {/* Pulse LED */}
      <Circle cx="56" cy="82" r="5" fill="#C9D3D6" />
      <Circle cx="56" cy="82" r="3.2" fill="#3B1D1A" />
      <Path d="M53 92 L56 88 L59 92 Z" fill="#46666C" />
      <SvgText x="56" y="99" textAnchor="middle" fontFamily={fonts.regular} fontSize="5" fill="#46666C">
        Pulse
      </SvgText>

      {/* Brand and rating plate */}
      <Path d="M103 72 L96 84 h5 l-1.5 7 7.5-10 h-5 z" fill="#07575B" />
      <SvgText x="110" y="86" fontFamily={fonts.extrabold} fontSize="10" fill="#003B46">
        elecon<TSpan fill="#07575B">sulit</TSpan>
      </SvgText>
      <SvgText x="105" y="108" textAnchor="middle" fontFamily={fonts.bold} fontSize="6.6" fill="#2B3B3E">
        Single Phase Smart kWh Submeter
      </SvgText>
      <SvgText x="30" y="120" fontFamily={fonts.regular} fontSize="5.2" fill="#46666C">
        Model: ECS-01
      </SvgText>
      <SvgText x="180" y="120" textAnchor="end" fontFamily={fonts.regular} fontSize="5.2" fill="#46666C">
        1-Phase 2-Wire
      </SvgText>
      <SvgText x="30" y="130" fontFamily={fonts.regular} fontSize="5.2" fill="#46666C">
        230V 5(60)A 60Hz CL1 1000imp/kWh
      </SvgText>
      <SvgText x="30" y="157" fontFamily={fonts.extrabold} fontSize="7" fill="#2B3B3E">
        No.
      </SvgText>
      <Rect x="46" y="148" width="62" height="12" rx="1.5" fill="#D6DEE0" />
      <SvgText x="77" y="157" textAnchor="middle" fontFamily={MONO} fontSize="6.5" fontWeight="800" fill="#2B3B3E">
        ROOM-02
      </SvgText>

      {/* QR sticker */}
      <Rect x="139" y="141" width="38" height="47" rx="2.5" fill="#FFFFFF" stroke="#C9D3D6" strokeWidth={0.8} />
      <Path d={SUBMETER_QR_PATH} fill="#01262D" />
      <SvgText x="158" y="184" textAnchor="middle" fontFamily={fonts.extrabold} fontSize="4.6" fill="#07575B">
        SCAN TO JOIN
      </SvgText>

      {/* Terminal block and screws */}
      <Rect x="22" y="200" width="166" height="48" rx="4" fill={url("term")} />
      <G fill="#050607">
        {SUBMETER_TERMINALS_X.map((x) => (
          <Rect key={x} x={x - 12} y="208" width="24" height="32" rx="3" />
        ))}
      </G>
      {SUBMETER_TERMINALS_X.map((x) => (
        <Circle key={x} cx={x} cy="224" r="7" fill={url("screw")} />
      ))}
      <G stroke="#3D474A" strokeWidth={1.6}>
        <Line x1="47" y1="224" x2="57" y2="224" />
        <Line x1="83" y1="224" x2="93" y2="224" />
        <Line x1="124" y1="219" x2="124" y2="229" />
        <Line x1="160" y1="219" x2="160" y2="229" />
      </G>

      {/* Clear main cover: tint, edge highlights, glare */}
      <Rect x="9" y="5" width="192" height="200" rx="18" fill={url("cover")} stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={1.6} />
      <Path d="M18 12 L62 12 L26 150 L18 150 Z" fill="#FFFFFF" opacity={0.22} />
      <Line x1="192" y1="22" x2="192" y2="190" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />

      {/* Clear lower terminal cover with cable slots */}
      <Path
        d="M20 246 H190 V292 Q190 304 178 304 H32 Q20 304 20 292 Z"
        fill="#E9F4F7"
        fillOpacity={0.38}
        stroke="#FFFFFF"
        strokeOpacity={0.9}
        strokeWidth={1.4}
      />
      <G fill="#FFFFFF" fillOpacity={0.55}>
        {SUBMETER_TERMINALS_X.map((x) => (
          <Rect key={x} x={x - 10} y="288" width="20" height="7" rx="3.5" />
        ))}
      </G>
      <Path d="M24 252 L60 252 L30 300 L24 300 Z" fill="#FFFFFF" opacity={0.25} />
    </Svg>
  );
}
