import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";

type Props = {
  visible: boolean;
  /** Tapping the dark background or the Android back button. */
  onClose: () => void;
  closeLabel?: string;
  children: ReactNode;
};

/**
 * Bottom sheet. The dark background just appears (quick fade); only the sheet itself
 * slides up from the bottom.
 */
export function Sheet({ visible, onClose, closeLabel = "Close", children }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable className="absolute inset-0 bg-black/40" onPress={onClose} accessibilityLabel={closeLabel} />
        <Animated.View entering={SlideInDown.duration(260)} style={{ maxHeight: "90%" }}>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}
