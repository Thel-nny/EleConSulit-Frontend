import { useLocalSearchParams } from "expo-router";
import { RoomManagement } from "../../../../components/landlord-property/RoomManagement";

export default function PropertyRooms() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RoomManagement id={id} />;
}
