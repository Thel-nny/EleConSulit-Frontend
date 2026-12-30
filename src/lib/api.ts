import Constants from "expo-constants";
import { getToken } from "./auth";

const TIMEOUT_MS = 15_000;

export function apiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!url) throw new Error("EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env.");
  // Local Docker and Expo share a computer. Its Wi-Fi address can change between sessions.
  if (__DEV__ && url === "expo-lan") {
    const host = Constants.expoConfig?.hostUri?.split(":")[0];
    if (!host || !/^(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}$/.test(host)) {
      throw new Error("Connect Expo Go over LAN or set EXPO_PUBLIC_API_URL to the backend URL.");
    }
    return `http://${host}:8000`;
  }
  if (!url.startsWith("https://") && !(__DEV__ && url.startsWith("http://"))) {
    throw new Error("EXPO_PUBLIC_API_URL must use https:// outside development.");
  }
  return url;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string | null = null,
    public retryAfter: number | null = null,
  ) {
    super(detail ?? `API request failed (${status})`);
    this.name = "ApiError";
  }
}

async function readDetail(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    const detail = (body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  } catch {
  }
  return null;
}

let onUnauthorized: (() => void) | undefined;

/** session.tsx registers this so any 401 (expired token) signs the user out. */
export function setUnauthorizedHandler(fn?: () => void) {
  onUnauthorized = fn;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  // Only relative paths, so a token is never sent to another host.
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("api() needs a relative path like /v1/me");
  }

  const token = await getToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  // For FormData (photo uploads) do NOT set Content-Type: fetch adds the boundary.

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${apiBaseUrl()}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 401 && token) onUnauthorized?.();
      const retryAfter = Number(response.headers.get("Retry-After"));
      throw new ApiError(
        response.status,
        await readDetail(response),
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
      );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
