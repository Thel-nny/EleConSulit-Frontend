import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

/** POST /v1/join-codes/check (no login needed). Matches RoomPreview in app/schemas/join.py. */
export type RoomPreview = { room_name: string; property_name: string };

/**
 * Which room a join code belongs to. Shared by "Room found" (Step 1) and "Sign Up"
 * (Step 2), so Step 2 never opens for a room that wasn't verified; the second screen
 * reuses the cached answer instead of asking again. Previewing creates no tenancy.
 */
export function useRoomPreview(code: string | null) {
  return useQuery({
    queryKey: ["join-code", code],
    queryFn: () =>
      api<RoomPreview>("/v1/join-codes/check", { method: "POST", body: JSON.stringify({ code }) }),
    enabled: code !== null,
    retry: false, // a wrong code stays wrong; let the user retry by hand
    staleTime: 0, // Recheck on navigation because the landlord can rotate or withdraw a code.
  });
}
