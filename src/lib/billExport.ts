import { File, Paths } from "expo-file-system";
import { fetch } from "expo/fetch";
import * as Sharing from "expo-sharing";
import { apiBaseUrl, ApiError } from "./api";
import { getToken } from "./auth";
import type { Bill } from "./TenantBills";

export type BillExportAction = "download" | "share";

function safePart(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** The file is only created after an authorized 200 response. */
export async function exportBill(bill: Bill, action: BillExportAction): Promise<"preview" | "share" | "save-menu"> {
  const token = await getToken();
  const response = await fetch(`${apiBaseUrl()}/v1/bills/${encodeURIComponent(bill.id)}/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let detail: string | null = null;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") detail = body.detail;
    } catch {}
    throw new ApiError(response.status, detail);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const filename = `eleconsulit-${safePart(bill.unit_name)}-v${bill.version}-${bill.id}.pdf`;
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  await file.write(bytes);
  if (action === "download" && await File.canPreview(file)) {
    await File.preview(file, { title: filename });
    return "preview";
  }
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error(action === "download"
      ? "This device cannot open or share the PDF. No copy was saved to your files."
      : "Sharing is not available on this device.");
  }
  await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: `Share ${bill.unit_name} bill` });
  return action === "share" ? "share" : "save-menu";
}

export function billExportError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403 || error.status === 404) return "You no longer have access to this bill. No file was downloaded.";
    if (error.status === 409) return "Only finalized bills can be downloaded.";
  }
  return error instanceof Error ? error.message : "The bill could not be downloaded. Please try again.";
}
