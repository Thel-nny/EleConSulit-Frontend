import { Text, type TextProps } from "react-native";
import { fonts, type FontWeight } from "../../lib/fonts";

type Props = TextProps & { weight?: FontWeight };

/**
 * Use instead of <Text> so every word is in Manrope.
 *   <AppText weight="extrabold" className="text-3xl text-ink">Title</AppText>
 * Size, color and spacing go in className. The font goes in `weight`, never in
 * className, so the two can't fight over fontFamily.
 */
export function AppText({ weight = "regular", style, ...rest }: Props) {
  return <Text {...rest} style={[{ fontFamily: fonts[weight] }, style]} />;
}
