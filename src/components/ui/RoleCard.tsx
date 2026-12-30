import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { colors } from "../../lib/colors";
import { AppText } from "./AppText";

type Props = {
  title: string;
  description: string;
  onPress: () => void;
};

export function RoleCard({ title, description, onPress }: Props) {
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
        className="flex-row items-center gap-3.5 rounded-[18px] border border-line bg-white px-4 py-3.5"
        style={{
          shadowColor: colors.primary.dark,
          shadowOpacity: 0.06,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 2,
        }}
      >
        {({ pressed }) => (
          <>
            <View className="h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-primary">
              {pressed ? <View className="h-3 w-3 rounded-full bg-primary" /> : null}
            </View>
            <View className="flex-1 gap-0.5">
              <AppText weight="extrabold" className="text-base text-ink">
                {title}
              </AppText>
              <AppText className="text-[13px] leading-[18px] text-muted">{description}</AppText>
            </View>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}
