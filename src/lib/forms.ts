import { ApiError } from "./api";

export const OFFLINE_MESSAGE = "Can't reach EleConSulit. Check your connection and try again.";

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
    if (e.detail) return e.detail; // the backend's own message, e.g. "This code has expired…"
    if (e.status === 429) return "Too many tries. Please wait a moment and try again.";
    return "That didn't work. Please check your details and try again.";
  }
  return OFFLINE_MESSAGE; 
}
