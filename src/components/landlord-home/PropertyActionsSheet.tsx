import { Feather } from "@expo/vector-icons";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../lib/colors";
import type { PropertySummary } from "../../lib/landlordProperties";
import { AppText } from "../ui/AppText";
import { IconTile, type IconName } from "../ui/IconTile";

type Props = {
  /** The property whose menu is open; null = closed. */
  property: PropertySummary | null;
  onClose: () => void;
  onEditDetails: (property: PropertySummary) => void;
  onManageRooms: (property: PropertySummary) => void;
};

function Action({ icon, title, hint, onPress }: { icon: IconName; title: string; hint: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      className="flex-row items-center gap-3.5 rounded-card p-3 active:bg-surface"
    >
      <IconTile icon={icon} />
      <View className="flex-1 gap-0.5">
        <AppText weight="bold" className="text-base text-ink">
          {title}
        </AppText>
        <AppText className="text-[13px] text-muted">{hint}</AppText>
      </View>
      <Feather name="chevron-right" size={18} color={colors.faint} />
    </Pressable>
  );
}

/**
 * A property's quick-actions menu on Home. Only the landlord's own properties are on
 * Home, and the backend refuses anyone else's anyway. Camera pairing is not offered
 * here: it stays in the administrator's workflow.
 */
export function PropertyActionsSheet({ property, onClose, onEditDetails, onManageRooms }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!property} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40" onPress={onClose} accessibilityLabel="Close menu" />
      {property ? (
        <View className="gap-2 rounded-t-[28px] bg-white px-4 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
          <View className="mb-2 h-1 w-10 self-center rounded-full bg-line" />
          <View className="gap-0.5 px-3 pb-1">
            <AppText weight="extrabold" className="text-lg text-ink">
              {property.name}
            </AppText>
            <AppText className="text-sm text-muted">{property.address}</AppText>
          </View>
          <Action
            icon="edit-3"
            title="Edit Property Details"
            hint="Name, address, provider and cutoff day"
            onPress={() => onEditDetails(property)}
          />
          <Action
            icon="grid"
            title="Manage Rooms/Submeters"
            hint="Add rooms and their submeter details"
            onPress={() => onManageRooms(property)}
          />
          <AppText className="px-3 pt-1 text-xs text-faint">
            Pairing a camera device to a submeter is done by the administrator.
          </AppText>
        </View>
      ) : null}
    </Modal>
  );
}
