import { api } from "./api";

/** A tenant's request to join a room. Matches JoinRequestOut in app/schemas/join.py. */
export type JoinRequest = {
  id: string;
  status: "PENDING" | "APPROVED" | "DECLINED";
  room_id: string;
  room_name: string;
  property_name: string;
  tenant_name: string;
  tenant_email: string;
  created_at: string;
  decided_at: string | null;
};

export const pendingRequests = {
  queryKey: ["join-requests", "pending"] as const,
  queryFn: () => api<JoinRequest[]>("/v1/join-requests"),
};
