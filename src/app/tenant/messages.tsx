import { View } from "react-native";
import { StatusCard } from "../../components/dashboard/JoinStatus";
import { Screen } from "../../components/ui/Screen";

/** Messages tab. Private tenant–landlord messages are CAP-114; until then, say so. */
export default function TenantMessages() {
  return (
    <Screen hero={{ eyebrow: "Messages", title: "Talk to your landlord" }}>
      <View className="gap-4">
        <StatusCard
          icon="message-square"
          title="Messages are coming soon"
          body="You'll be able to message your landlord about bills and readings here."
        />
      </View>
    </Screen>
  );
}
