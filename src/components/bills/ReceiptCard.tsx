import { useMutation } from "@tanstack/react-query";
import { Modal, Platform, View } from "react-native";
import {
  AcknowledgmentErrorMessage,
  DownloadAndSaveAcknowledgment,
  IsAcknowledgmentUnavailable,
} from "../../lib/PaymentAcknowledgment";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { IconTile } from "../ui/IconTile";

/** Downloads the server-issued non-BIR acknowledgment for a paid bill. */
export function ReceiptCard({ billId }: { billId: string }) {
  const download = useMutation({
    mutationFn: () => DownloadAndSaveAcknowledgment(billId),
  });
  const unavailable = IsAcknowledgmentUnavailable(download.error);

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
