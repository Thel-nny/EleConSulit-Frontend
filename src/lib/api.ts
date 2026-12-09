import { getToken } from "./auth";

/** Every backend call goes through api(). Screens never call fetch directly. */

const TIMEOUT_MS = 15_000;

function baseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!url) throw new Error("EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env.");
  // http:// is allowed only in development (backend on your LAN). Release builds need https://.
  if (!url.startsWith("https://") && !(__DEV__ && url.startsWith("http://"))) {
    throw new Error("EXPO_PUBLIC_API_URL must use https:// outside development.");
  }
  return url;
}

/**
 * Thrown for any non-2xx response. `status` is the HTTP status code.
 * `detail` is the backend's message for the user (FastAPI's "detail"), if it sent one,
 * e.g. "This code has expired. Tap 'Resend code' to get a new one".
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string | null = null,
    /** Seconds to wait, from the Retry-After header of a 429 response. */
    public retryAfter: number | null = null,
  ) {
    super(detail ?? `API request failed (${status})`);
    this.name = "ApiError";
  }
}

/** FastAPI sends {"detail": "text"}, or for 422 {"detail": [{"msg": "..."}]}. */
async function readDetail(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    const detail = (body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  } catch {
    // Not JSON (e.g. a proxy error page): no message to show.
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
    const response = await fetch(`${baseUrl()}${path}`, {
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
