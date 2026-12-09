import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export type RoomPreview = { room_name: string; property_name: string };

export function useRoomPreview(code: string | null) {
  return useQuery({
    queryKey: ["join-code", code],
    queryFn: () =>
      api<RoomPreview>("/v1/join-codes/check", { method: "POST", body: JSON.stringify({ code }) }),
    enabled: code !== null,
    retry: false,
    staleTime: Infinity,
  });
}
