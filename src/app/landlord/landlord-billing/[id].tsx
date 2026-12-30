import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import * as Linking from "expo-linking";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { TextField } from "../../../components/ui/TextField";
import { apiBaseUrl, ApiError } from "../../../lib/api";
import { billExportError, exportBill, type BillExportAction } from "../../../lib/billExport";
import { correctedReadingError, isLandlordRateInput, validLandlordRate } from "../../../lib/landlordBilling";
import { colors } from "../../../lib/colors";
import {
  CanSubmitProof,
  DecidePaymentProof,
  FormatBillMonth,
  FormatDay,
  FormatPeso,
  GetPaymentProofs,
  GetPaymentProofLink,
  GetTenantBill,
  ManilaToday,
  ReviseBill,
  type Bill,
  type PaymentProof,
} from "../../../lib/TenantBills";

export default function LandlordBillDetail() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const bill = useQuery({ queryKey: ["landlord", "bills", id], queryFn: () => GetTenantBill(id), enabled: !!id });
  const proofs = useQuery({
    queryKey: ["landlord", "bills", id, "proofs"],
    queryFn: () => GetPaymentProofs(id),
    enabled: !!bill.data,
  });
  const [working, setWorking] = useState<BillExportAction | null>(null);
  const [message, setMessage] = useState("");
  const [savedRevision, setSavedRevision] = useState<{ originalId: string; version: number }>();

  async function run(action: BillExportAction) {
    if (!bill.data) return;
    setWorking(action);
    setMessage("");
    try {
      const result = await exportBill(bill.data, action);
      setMessage({
        preview: "Bill PDF opened in preview.",
        share: "Share menu opened for this bill version.",
        "save-menu": "Preview unavailable. The share menu opened so you could save a copy.",
      }[result]);
    } catch (error) {
      setMessage(billExportError(error));
    } finally {
      setWorking(null);
    }
  }

  if (!id) {
    return <Screen back><AppText className="text-danger">No bill was selected.</AppText></Screen>;
  }
  if (bill.isPending) return <Screen back><ActivityIndicator color={colors.primary.DEFAULT} /></Screen>;
  if (bill.isError || !bill.data) {
    return <Screen back><View className="gap-3 rounded-card border border-line bg-white p-4"><AppText className="text-danger">This bill is unavailable or you do not have access.</AppText><Button title="Try again" variant="outline" onPress={() => void bill.refetch()} /></View></Screen>;
  }
  const data = bill.data;
  if (data.status === "DRAFT" || data.status === "PENDING_READING" || data.status === "SUPERSEDED") {
    return <Screen back><AppText>Open this room from Billing to view its current bill.</AppText></Screen>;
  }
  return (
    <Screen
      aboveTabs
      back
      hero={{ eyebrow: `${data.unit_name} · Version ${data.version}`, title: FormatPeso(data.total_amount), subtitle: FormatBillMonth(data) }}
      footer={<View className="gap-3"><Button title="Download PDF" icon="download" loading={working === "download"} disabled={!!working} onPress={() => void run("download")} /><Button title="Share PDF" icon="share-2" variant="outline" loading={working === "share"} disabled={!!working} onPress={() => void run("share")} />{message ? <AppText accessibilityLiveRegion="polite" className="text-center text-sm text-muted">{message}</AppText> : null}</View>}
    >
      <View className="gap-5">
        <BillBreakdown bill={data} />
        <Button title="Refresh payment evidence" variant="outline" icon="refresh-cw"
          onPress={() => void queryClient.invalidateQueries({ queryKey: ["landlord", "bills", id] })} />
        {savedRevision?.originalId === data.id ? (
          <AppText accessibilityLiveRegion="polite" className="text-sm text-primary">
            Version {savedRevision.version} was created.
          </AppText>
        ) : null}
        <RevisionCard key={data.id} bill={data} onSaved={(revised) => {
          setSavedRevision({ originalId: data.id, version: revised.version });
          queryClient.setQueryData(["landlord", "bills", revised.id], revised);
          void queryClient.invalidateQueries({ queryKey: ["landlord", "bills"] });
          void queryClient.invalidateQueries({ queryKey: ["landlord", "cycle-readings"] });
          void queryClient.invalidateQueries({ queryKey: ["landlord", "billing-periods"] });
        }} />
        {proofs.isPending ? (
          <ActivityIndicator accessibilityLabel="Loading payment evidence" color={colors.primary.DEFAULT} />
        ) : proofs.isError ? (
          <View className="gap-3 rounded-card border border-line bg-white p-4">
            <AppText className="text-sm text-danger">Payment evidence could not be loaded.</AppText>
            <Button title="Retry payment evidence" variant="outline" onPress={() => void proofs.refetch()} />
          </View>
        ) : (
          <ProofReviewCard
            bill={data}
            proofs={proofs.data}
            onSaved={(updated) => {
              queryClient.setQueryData(["landlord", "bills", id], updated);
              void queryClient.invalidateQueries({ queryKey: ["landlord", "billing-periods"] });
              void queryClient.invalidateQueries({ queryKey: ["landlord", "bills"] });
            }}
          />
        )}
      </View>
    </Screen>
  );
}

function RevisionCard({ bill, onSaved }: { bill: Bill; onSaved: (bill: Bill) => void }) {
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(bill.current_reading_kwh);
  const [rate, setRate] = useState(() => {
    // Strip database padding (12.3400). Never silently round a historical rate.
    const saved = String(Number(bill.rate_per_kwh));
    return validLandlordRate(saved) ? saved : "";
  });
  const [reason, setReason] = useState("");
  const readingError = correctedReadingError(reading, bill.previous_reading_kwh);
  const revision = useMutation({
    mutationFn: () => ReviseBill(bill.id, {
      current_reading_kwh: reading.trim(),
      rate_per_kwh: rate,
      provider_rate_per_kwh: bill.provider_rate_per_kwh,
      due_date: bill.due_date,
      overheads: bill.overheads,
      reason: reason.trim(),
    }),
    onSuccess: (saved) => {
      onSaved(saved);
      setOpen(false);
    },
  });
  if (bill.status === "DRAFT" || bill.status === "SUPERSEDED" || !bill.is_latest_version) return null;
  return (
    <View className="gap-3 rounded-card border border-line bg-white p-4">
      <AppText weight="extrabold" className="text-lg text-ink">Correct this bill</AppText>
      <AppText className="text-sm leading-5 text-muted">A correction creates a new version. Version {bill.version} stays unchanged for the audit trail.</AppText>
      {open ? (
        <View className="gap-4">
          <TextField label="Corrected current reading (kWh)" value={reading} keyboardType="decimal-pad" onChangeText={setReading} error={readingError} />
          <TextField
            label="Corrected rate (₱ per kWh)"
            value={rate}
            keyboardType="decimal-pad"
            placeholder="12.34"
            onChangeText={(text) => {
              if (isLandlordRateInput(text)) setRate(text);
            }}
            error={validLandlordRate(rate) ? undefined : "Enter ₱0.01 to ₱99.99 per kWh."}
          />
          <TextField label="Reason for correction" value={reason} onChangeText={setReason} maxLength={255} error={!reason.trim() ? "A correction reason is required." : undefined} />
          {revision.isError ? <AppText className="text-sm text-danger">{serviceError(revision.error, "The revision was not saved.")}</AppText> : null}
          <Button title="Save as new version" icon="save" loading={revision.isPending} disabled={!reason.trim() || !!readingError || !validLandlordRate(rate)} onPress={() => revision.mutate()} />
          <Button title="Cancel" variant="outline" disabled={revision.isPending} onPress={() => setOpen(false)} />
        </View>
      ) : <Button title="Create corrected version" icon="edit-3" variant="outline" onPress={() => setOpen(true)} />}
    </View>
  );
}

function ProofReviewCard({ bill, proofs, onSaved }: { bill: Bill; proofs: PaymentProof[]; onSaved: (bill: Bill) => void }) {
  const submitted = proofs.filter((proof) => proof.review_status === "SUBMITTED");
  if (!proofs.length) return null;
  return (
    <View className="gap-3 rounded-card border border-line bg-white p-4">
      <AppText weight="extrabold" className="text-lg text-ink">Payment evidence</AppText>
      <AppText className="text-sm text-muted">{!CanSubmitProof(bill) ? "Review closed for this version." : submitted.length ? `${submitted.length} submission${submitted.length === 1 ? "" : "s"} waiting for review.` : "All submitted evidence has been reviewed."}</AppText>
      {proofs.map((proof) => <ProofDecision key={proof.id} bill={bill} proof={proof} onSaved={onSaved} />)}
    </View>
  );
}

function ProofDecision({ bill, proof, onSaved }: { bill: Bill; proof: PaymentProof; onSaved: (bill: Bill) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const decision = useMutation({
    mutationFn: (choice: "APPROVE" | "REJECT") => DecidePaymentProof(proof.id, choice, note),
    onSuccess: onSaved,
  });
  const openEvidence = useMutation({
    mutationFn: async () => {
      const link = await GetPaymentProofLink(proof.id);
      await Linking.openURL(`${apiBaseUrl()}${link.url}`);
    },
  });
  const result = bill.status === "PAID" ? "PAID" : bill.due_date && bill.due_date < ManilaToday() ? "OVERDUE" : "SENT";
  return (
    <View className="gap-3 border-t border-line pt-3">
      <AppText weight="bold" className="text-sm text-ink">{proof.content_type === "application/pdf" ? "PDF evidence" : "Photo evidence"}</AppText>
      <Button title="View evidence" icon="eye" variant="outline" loading={openEvidence.isPending} onPress={() => openEvidence.mutate()} />
      {openEvidence.isError ? <AppText className="text-sm text-danger">{serviceError(openEvidence.error, "The evidence could not be opened.")}</AppText> : null}
      {proof.review_status !== "SUBMITTED" ? (
        <AppText className={proof.review_status === "APPROVED" ? "text-sm text-primary" : "text-sm text-danger"}>
          {proof.review_status === "APPROVED" ? "Approved · PAID" : `Rejected · ${result}${proof.rejection_note ? ` · ${proof.rejection_note}` : ""}`}
        </AppText>
      ) : !CanSubmitProof(bill) ? (
        <AppText className="text-sm text-muted">Review closed</AppText>
      ) : rejecting ? (
        <View className="gap-3">
          <TextField label="Rejection note" value={note} onChangeText={setNote} maxLength={255} error={!note.trim() ? "A rejection note is required." : undefined} />
          {decision.isError ? <AppText className="text-sm text-danger">{serviceError(decision.error, "The rejection was not saved.")}</AppText> : null}
          <Button title="Reject evidence" loading={decision.isPending} disabled={!note.trim()} onPress={() => decision.mutate("REJECT")} />
          <Button title="Cancel" variant="outline" disabled={decision.isPending} onPress={() => setRejecting(false)} />
        </View>
      ) : (
        <View className="gap-2">
          {decision.isError ? <AppText className="text-sm text-danger">{serviceError(decision.error, "The decision was not saved.")}</AppText> : null}
          <Button title="Approve payment" icon="check" loading={decision.isPending} onPress={() => decision.mutate("APPROVE")} />
          <Button title="Reject with note" icon="x" variant="outline" disabled={decision.isPending} onPress={() => { decision.reset(); setRejecting(true); }} />
        </View>
      )}
    </View>
  );
}

function serviceError(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.detail) return `${error.detail} ${fallback}`;
  return fallback;
}

function BillBreakdown({ bill }: { bill: Bill }) {
  return (
    <View className="gap-5">
      <View className="gap-3 rounded-card border border-line bg-white p-4">
        <AppText weight="extrabold" className="text-lg text-ink">Selected finalized version</AppText>
        <Line label="Version" value={`${bill.version}`} />
        <Line label="Bill ID" value={bill.id} />
        <Line label="Period" value={`${FormatDay(bill.period_start)} - ${FormatDay(bill.period_end)}`} />
        <Line label="Previous reading" value={`${Number(bill.previous_reading_kwh).toFixed(3)} kWh`} />
        <Line label="Current reading" value={`${Number(bill.current_reading_kwh).toFixed(3)} kWh`} />
        <Line label="Consumed" value={`${Number(bill.total_kwh).toFixed(3)} kWh`} />
        <Line label="Rate" value={`${FormatPeso(bill.rate_per_kwh)} / kWh`} />
        <Line label="Total" value={FormatPeso(bill.total_amount)} strong />
      </View>
      <View className="gap-3 rounded-card border border-line bg-white p-4">
        <AppText weight="extrabold" className="text-lg text-ink">Overhead items</AppText>
        {bill.overheads.length ? bill.overheads.map((item, index) => <Line key={`${item.reason}-${index}`} label={item.reason} value={item.amount_per_kwh ? `${FormatPeso(item.amount_per_kwh)} / kWh` : "Included in rate"} />) : <AppText className="text-sm text-muted">No overhead items.</AppText>}
      </View>
      <View className="rounded-card bg-primary-tint p-4"><AppText weight="bold" className="text-sm leading-5 text-primary-dark">The PDF includes the previous and current meter-photo evidence stored with this bill&apos;s readings.</AppText></View>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <View className="flex-row justify-between gap-4"><AppText weight={strong ? "bold" : "regular"} className="flex-1 text-sm text-muted">{label}</AppText><AppText weight={strong ? "extrabold" : "semibold"} className="max-w-[60%] text-right text-sm text-ink">{value}</AppText></View>;
}
