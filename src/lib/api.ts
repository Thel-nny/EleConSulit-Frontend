import { getToken } from "./auth";

const TIMEOUT_MS = 15_000;

function baseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!url) throw new Error("EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env.");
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

export type ApiBinaryFile = {
  content: Uint8Array<ArrayBuffer>;
  filename: string | null;
};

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

function getAttachmentFilename(header: string | null): string | null {
  if (!header) return null;

  const encoded = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)?.[1]?.trim();
  let filename: string | undefined;
  if (encoded) {
    try {
      filename = decodeURIComponent(encoded.replace(/^"|"$/g, ""));
    } catch {
      filename = undefined;
    }
  }

  filename ??= header.match(/filename\s*=\s*(?:"((?:\\.|[^"])*)"|([^;]*))/i)?.slice(1).find(Boolean)?.trim();
  const safeName = filename
    ?.split(/[\\/]/)
    .pop()
    ?.replace(/[<>:"|?*\u0000-\u001f]/g, "_")
    .trim();

  return safeName && safeName !== "." && safeName !== ".." ? safeName : null;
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

/** Downloads an authenticated PDF attachment and preserves its server filename. */
export async function apiBinaryFile(path: string): Promise<ApiBinaryFile> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("apiBinaryFile() needs a relative path like /v1/bills/{id}/acknowledgment");
  }

  const token = await getToken();
  const headers = new Headers({ Accept: "application/pdf" });
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl()}${path}`, {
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

    if (!response.headers.get("Content-Type")?.toLowerCase().startsWith("application/pdf")) {
      throw new Error("The acknowledgment endpoint returned an unexpected file type.");
    }

    const content = new Uint8Array(await response.arrayBuffer());
    if (content.byteLength === 0) throw new Error("The acknowledgment file was empty.");
    return {
      content,
      filename: getAttachmentFilename(response.headers.get("Content-Disposition")),
    };
  } finally {
    clearTimeout(timer);
  }
}
