import { Directory } from "expo-file-system";
import { Platform } from "react-native";
import { ApiError } from "./api";
import { DownloadAcknowledgment } from "./TenantBills";

export async function DownloadAndSaveAcknowledgment(billId: string): Promise<string | null> {
  const attachment = await DownloadAcknowledgment(billId);
  const filename = attachment.filename ?? `payment-acknowledgment-${billId}.pdf`;

  try {
    return await SaveAcknowledgment(attachment.content, filename);
  } catch (error) {
    if (IsFolderPickerCancelled(error)) return null;
    throw new AcknowledgmentSaveError(error instanceof Error ? error.message : null);
  }
}

export function IsAcknowledgmentUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export function AcknowledgmentErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session may have expired. Sign in again, then retry the download.";
    if (error.status === 403) return "Your account isn't authorized to download this acknowledgment.";
    return `The server returned HTTP ${error.status}${error.detail ? `: ${error.detail}` : "."}`;
  }

  if (error instanceof AcknowledgmentSaveError) return error.message;
  if (error instanceof TypeError) {
    return "Could not reach the backend. On a physical phone, use your computer's LAN IP instead of localhost.";
  }
  if (error instanceof Error && error.name === "AbortError") {
    return "The request timed out. Check that the backend is running and try again.";
  }
  if (error instanceof Error) return error.message;
  return "The acknowledgment download failed for an unexpected reason.";
}

class AcknowledgmentSaveError extends Error {
  constructor(message: string | null) {
    super(
      message
        ? `The PDF was downloaded, but could not be saved: ${message}`
        : "The PDF was downloaded, but could not be saved.",
    );
    this.name = "AcknowledgmentSaveError";
  }
}

function IsFolderPickerCancelled(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return message.includes("cancelled by the user") && (message.includes("picker") || message.includes("picking"));
}

async function SaveAcknowledgment(
  content: Uint8Array<ArrayBuffer>,
  filename: string,
): Promise<string> {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([content], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return filename;
  }

  const directory = await Directory.pickDirectoryAsync();
  const file = directory.createFile(filename, "application/pdf");
  await file.write(content);
  return filename;
}
