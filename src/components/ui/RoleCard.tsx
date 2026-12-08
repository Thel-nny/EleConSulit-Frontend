import { Feather } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";
import { IconTile, type IconName } from "./IconTile";

type Props = {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
};

/**
 * The "I'm a tenant" / "I'm a landlord" cards. A yellow "live wire" strip on the
 * left edge, and the card squeezes slightly when pressed.
 */
export function RoleCard({ icon, title, description, onPress }: Props) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => scale.set(withSpring(0.98, { duration: 120 }))}
        onPressOut={() => scale.set(withSpring(1, { duration: 200 }))}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={description}
        className="flex-row items-center gap-4 overflow-hidden rounded-card border border-line bg-white p-4 pl-5 active:bg-primary-tint"
        style={{
          shadowColor: colors.primary.dark,
          shadowOpacity: 0.06,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
        }}
      >
        <View className="absolute bottom-0 left-0 top-0 w-1.5 bg-energy" />
        <IconTile icon={icon} tone="solid" />
        <View className="flex-1 gap-1">
          <AppText weight="bold" className="text-base text-ink">
            {title}
          </AppText>
          <AppText className="text-sm leading-5 text-muted">{description}</AppText>
        </View>
        <Feather name="chevron-right" size={20} color={colors.primary.DEFAULT} />
      </Pressable>
    </Animated.View>
  );
}
