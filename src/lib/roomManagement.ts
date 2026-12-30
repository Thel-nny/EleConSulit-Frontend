import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export const deviceLabels = {
  READING: "Reading the submeter",
  STALE: "No recent readings",
  DISABLED: "Device disabled",
  WAITING: "Waiting for first reading",
  UNPAIRED: "No device paired",
  NO_METER: "No submeter registered",
};

export type ManagedRoom = {
  id: string;
  name: string;
  health: keyof typeof deviceLabels;
  last_reading: string | null;
  tenant_name: string | null;
  assignment_id: string | null;
  has_invite: boolean;
};
type RoomList = { id: string; name: string; address: string; rooms: ManagedRoom[] };
export type Capacity = { used: number; limit: number; pending: boolean };
export const capacityParams = (id?: string) => id ? `?property_id=${encodeURIComponent(id)}` : "";

export function useCapacity(id?: string) {
  return useQuery({
    queryKey: ["landlord", "capacity", id ?? "properties"],
    queryFn: () => api<Capacity>("/v1/capacity" + capacityParams(id)),
    staleTime: 0,
    refetchInterval: query => query.state.data?.pending ? 15_000 : false,
  });
}

export function useRooms(id: string) {
  return useQuery({
    queryKey: ["landlord", "rooms", id],
    queryFn: () => api<RoomList>(`/v1/properties/${encodeURIComponent(id)}/rooms`),
    refetchInterval: 30_000,
    staleTime: 0,
  });
}
