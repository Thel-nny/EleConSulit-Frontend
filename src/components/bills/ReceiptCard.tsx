import { useMutation } from "@tanstack/react-query";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform, View } from "react-native";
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
      await SaveAcknowledgment(
        attachment.content,
        attachment.filename ?? `payment-acknowledgment-${billId}.pdf`,
      );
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
              Couldn&apos;t download the acknowledgment. Check your connection and try again.
            </AppText>
          ) : null}
          <Button
            title="Download payment acknowledgment"
            icon="download"
            variant="outline"
            loading={download.isPending}
            onPress={() => download.mutate()}
          />
        </>
      )}
    </View>
  );
}

async function SaveAcknowledgment(content: Uint8Array<ArrayBuffer>, filename: string): Promise<void> {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([content], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(content);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is not available on this device.");
  }
  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Save payment acknowledgment",
    mimeType: "application/pdf",
  });
}
