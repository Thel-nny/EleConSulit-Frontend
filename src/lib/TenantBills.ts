import { ApiError, api } from "./api";

/** Tenant bills, payment proofs and acknowledgments via /v1/bills. */

/** Must match the backend's BillStatus enum. */
export type BillStatus = "PENDING_READING" | "OVERDUE" | "DRAFT" | "SENT" | "PAID" | "SUPERSEDED" | "REVISED";

/** A bill from GET /v1/bills (amounts are strings). */
export type Bill = {
  id: string;
  unit_id: string;
  unit_name: string;
  version: number;
  status: BillStatus;
  period_start: string; // "YYYY-MM-DD"
  period_end: string;
  previous_reading_kwh: string;
  current_reading_kwh: string;
  total_kwh: string;
  rate_per_kwh: string;
  electricity_charge: string;
  total_amount: string;
  due_date: string | null;
  sent_at: string | null;
  provider_rate_per_kwh: string | null;
  overheads: { reason: string; amount_per_kwh: string | null }[];
  revises_bill_id: string | null;
  is_latest_version: boolean;
};

/** One uploaded payment proof, as the backend returns it. */
export type PaymentProof = {
  id: string;
  bill_id: string;
  content_type: string;
  size_bytes: number;
  uploaded_at: string;
  review_status: "SUBMITTED" | "APPROVED" | "REJECTED";
  rejection_note: string | null;
  reviewed_at: string | null;
};

/** Payment acknowledgment. Returned by GET /v1/bills/{id}/receipt. */
export type Receipt = {
  receipt_number: string;
  bill_id: string;
  amount: string;
  /** The day the landlord confirmed the payment, "YYYY-MM-DD". */
  payment_date: string;
  payer_name: string;
  payee_name: string;
  /** When the acknowledgment was issued. ISO 8601. */
  issued_at: string;
  disclaimer: string;
};

/** The photo a tenant picked, as expo-image-picker gives it. */
export type ProofFile = {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
};

/** The backend's limits for payment proofs (app/services/payment_proofs.py). */
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;
export const MAX_PROOFS_PER_BILL = 5;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Combine the saved status, due date and payment review state. */
export type BillStage = "TO_PAY" | "OVERDUE" | "PROOF_SENT" | "PAID" | "REPLACED";

export function GetBillStage(bill: Bill, proofCount: number, today = ManilaToday()): BillStage {
  if (bill.status === "PAID") return "PAID";
  if (bill.status === "SUPERSEDED" || !bill.is_latest_version) return "REPLACED";
  if (proofCount > 0) return "PROOF_SENT";
  if (bill.status === "OVERDUE" || (bill.due_date && bill.due_date < today)) return "OVERDUE";
  return "TO_PAY";
}

/** Only the latest unpaid version accepts evidence. */
export function CanSubmitProof(bill: Bill): boolean {
  return bill.is_latest_version && (bill.status === "SENT" || bill.status === "REVISED" || bill.status === "OVERDUE");
}

/** Problem with a picked file, or null if fine. */
export function CheckProofFile(file: ProofFile): string | null {
  if (file.mimeType && !PROOF_TYPES.includes(file.mimeType)) {
    return "Choose a JPG, PNG or WebP photo.";
  }
  if (file.fileSize && file.fileSize > MAX_PROOF_BYTES) {
    return "This photo is bigger than 5 MB. Try a screenshot instead.";
  }
  return null;
}

/** Turns an upload error into words a tenant understands. */
export function ProofErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409) return "This bill can't take more proof. It may already be paid, or have 5 proofs.";
    if (error.status === 413) return "The photo is bigger than 5 MB.";
    if (error.status === 415) return "That file type isn't accepted. Use a JPG, PNG or WebP photo.";
    if (error.status === 404) return "This bill wasn't found. It may have been replaced.";
    return "The upload didn't go through.";
  }
  return "The upload didn't go through. Check your internet connection.";
}

// ---- Calls ------------------------------------------------------------------------

/** The tenant's bills (all but drafts), newest first. */
export function GetTenantBills(): Promise<Bill[]> {
  return api<Bill[]>("/v1/bills");
}

export function GetTenantBill(billId: string): Promise<Bill> {
  return api<Bill>(`/v1/bills/${encodeURIComponent(billId)}`);
}

export function GetPaymentProofs(billId: string): Promise<PaymentProof[]> {
  return api<PaymentProof[]>(`/v1/bills/${encodeURIComponent(billId)}/payment-proofs`);
}

export function GetPaymentProofLink(proofId: string): Promise<{ url: string; expires_at: string }> {
  return api<{ url: string; expires_at: string }>(`/v1/payment-proofs/${encodeURIComponent(proofId)}/link`, {
    method: "POST",
  });
}

/** Uploads a payment photo; on failure nothing changes and the tenant can retry. */
export function SubmitPaymentProof(billId: string, file: ProofFile): Promise<PaymentProof> {
  const form = new FormData();
  // React Native's FormData takes { uri, name, type } for files.
  form.append("file", {
    uri: file.uri,
    name: file.fileName ?? "payment-proof.jpg",
    type: file.mimeType ?? "image/jpeg",
  } as unknown as Blob);
  return api<PaymentProof>(`/v1/bills/${encodeURIComponent(billId)}/payment-proofs`, {
    method: "POST",
    body: form,
  });
}

export type BillRevisionInput = {
  current_reading_kwh: string;
  rate_per_kwh: string;
  provider_rate_per_kwh: string | null;
  due_date: string | null;
  overheads: { reason: string; amount_per_kwh: string | null }[];
  reason: string;
};

export function ReviseBill(billId: string, input: BillRevisionInput): Promise<Bill> {
  return api<Bill>(`/v1/bills/${encodeURIComponent(billId)}/revisions`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function DecidePaymentProof(
  proofId: string,
  decision: "APPROVE" | "REJECT",
  note?: string,
): Promise<Bill> {
  return api<Bill>(`/v1/payment-proofs/${encodeURIComponent(proofId)}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision, note: note?.trim() || null }),
  });
}

/** The acknowledgment for a PAID bill, or null if none yet (404). */
export async function GetReceipt(billId: string): Promise<Receipt | null> {
  try {
    return await api<Receipt>(`/v1/bills/${encodeURIComponent(billId)}/receipt`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

// ---- Formatting -------------------------------------------------------------------

/** Today in the Philippines, "YYYY-MM-DD". */
export function ManilaToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

/** "₱1,918.62", always two decimals. */
export function FormatPeso(amount: string | number): string {
  const value = Number(amount);
  return `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "YYYY-MM-DD" to a local Date (not UTC). */
function ParseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "Dec 15, 2026" */
export function FormatDay(day: string): string {
  return ParseDay(day).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

/** "November 2026": the month a bill is for. */
export function FormatBillMonth(bill: Bill): string {
  return ParseDay(bill.period_start).toLocaleDateString("en-PH", { month: "long", year: "numeric" });
}

/** Receipt as plain text for sharing (until there's a PDF). */
export function ReceiptAsText(receipt: Receipt, bill: Bill): string {
  return [
    "EleConSulit: Payment Acknowledgment",
    `Receipt no.: ${receipt.receipt_number}`,
    `Bill: ${bill.unit_name}, ${FormatBillMonth(bill)} (${receipt.bill_id})`,
    `Amount paid: ${FormatPeso(receipt.amount)}`,
    `Confirmed on: ${FormatDay(receipt.payment_date)}`,
    `Paid by: ${receipt.payer_name}`,
    `Received by: ${receipt.payee_name}`,
    `Issued: ${new Date(receipt.issued_at).toLocaleString("en-PH")}`,
    "",
    receipt.disclaimer,
  ].join("\n");
}
