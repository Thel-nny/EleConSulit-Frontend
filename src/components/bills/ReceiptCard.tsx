import { useMutation } from "@tanstack/react-query";
import { Directory } from "expo-file-system";
import { Modal, Platform, View } from "react-native";
import { ApiError } from "../../lib/api";
import { DownloadAcknowledgment } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/IconTile";

/** Downloads the server-issued non-BIR acknowledgment for a paid bill. */
export function ReceiptCard({ billId }: { billId: string }) {
  const download = useMutation({
    mutationFn: async () => {
      const attachment = await DownloadAcknowledgment(billId);
      try {
        return await SaveAcknowledgment(
          attachment.content,
          attachment.filename ?? `payment-acknowledgment-${billId}.pdf`,
        );
      } catch (error) {
        if (IsFolderPickerCancelled(error)) return null;
        throw new AcknowledgmentSaveError(error instanceof Error ? error.message : null);
      }
    },
  });
  const unavailable = download.error instanceof ApiError && download.error.status === 404;

  return (
    <View className="gap-4 rounded-card border border-line bg-white p-4">
      <View className="flex-row items-center gap-3">
        <IconTile icon="check-circle" tone="solid" round />
        <View className="flex-1 gap-1">
          <AppText weight="bold" className="text-base text-ink">
            Bill marked as paid
          </AppText>
          <AppText className="text-sm leading-5 text-muted">
            Download the non-BIR payment acknowledgment for your records.
          </AppText>
          {Platform.OS !== "web" ? (
            <AppText className="text-xs leading-5 text-muted">
              You&apos;ll choose a folder to save the PDF.
            </AppText>
          ) : null}
        </View>
      </View>

      {unavailable ? (
        <AppText className="text-sm text-muted">
          Acknowledgment not available. No file was downloaded.
        </AppText>
      ) : (
        <>
          {download.isError ? (
            <AppText className="text-sm text-danger">
              {AcknowledgmentErrorMessage(download.error)}
            </AppText>
          ) : null}
          <Button
            title="Download PDF"
            icon="download"
            variant="primary"
            loading={download.isPending}
            onPress={() => download.mutate()}
          />
        </>
      )}

      <Modal
        visible={download.isSuccess && !!download.data}
        transparent
        animationType="fade"
        onRequestClose={() => download.reset()}
      >
        <View
          accessibilityViewIsModal
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: "rgba(12, 24, 39, 0.55)" }}
        >
          <View className="w-full gap-5 rounded-card border border-line bg-white p-5">
            <View className="items-center gap-3">
              <IconTile icon="check-circle" tone="solid" size="lg" round />
              <AppText weight="extrabold" className="text-center text-xl text-ink">
                {Platform.OS === "web" ? "Download started" : "Download complete"}
              </AppText>
              <AppText className="text-center text-sm leading-5 text-muted">
                {Platform.OS === "web"
                  ? "Your browser should save the acknowledgment. Check its downloads."
                  : "Your acknowledgment was saved to the folder you selected."}
              </AppText>
            </View>

            <View className="rounded-field bg-surface px-4 py-3">
              <AppText weight="semibold" className="text-center text-sm text-ink">
                {download.data}
              </AppText>
            </View>

            <Button title="Done" onPress={() => download.reset()} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

class AcknowledgmentSaveError extends Error {
  constructor(message: string | null) {
    super(message ? `The PDF was downloaded, but could not be saved: ${message}` : "The PDF was downloaded, but could not be saved.");
    this.name = "AcknowledgmentSaveError";
  }
}

function AcknowledgmentErrorMessage(error: unknown): string {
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

function IsFolderPickerCancelled(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return message.includes("cancelled by the user") && (message.includes("picker") || message.includes("picking"));
}

async function SaveAcknowledgment(
  content: Uint8Array<ArrayBuffer>,
  filename: string,
): Promise<string | null> {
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
