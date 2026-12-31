import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { BillStatusBadge } from "../../../components/bills/BillStatusBadge";
import { PaymentProofForm } from "../../../components/bills/PaymentProofForm";
import { ReceiptCard } from "../../../components/bills/ReceiptCard";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { IconTile } from "../../../components/ui/IconTile";
import { Screen } from "../../../components/ui/Screen";
import { formatRate } from "../../../lib/billingCycles";
import { colors } from "../../../lib/colors";
import {
  CanSubmitProof,
  FormatBillMonth,
  FormatDay,
  FormatPeso,
  GetBillStage,
  GetPaymentProofs,
  GetReceipt,
  GetTenantBill,
  MAX_PROOFS_PER_BILL,
  type Bill,
  type PaymentProof,
} from "../../../lib/TenantBills";

/** One bill: its breakdown, then proof upload, waiting notice, or acknowledgment. */
export default function TenantBillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  const bill = useQuery({ queryKey: ["tenant", "bills", id], queryFn: () => GetTenantBill(id) });
  const proofs = useQuery({
    queryKey: ["tenant", "bills", id, "proofs"],
    queryFn: () => GetPaymentProofs(id),
  });
  const receipt = useQuery({
    queryKey: ["tenant", "bills", id, "receipt"],
    queryFn: () => GetReceipt(id),
    enabled: bill.data?.status === "PAID",
  });

  // After an upload: reload this bill, its proofs, and the list.
  function Reload() {
    void queryClient.invalidateQueries({ queryKey: ["tenant", "bills"] });
  }

  if (bill.isPending || proofs.isPending) {
    return (
      <Screen back>
        <View className="items-center py-12">
          <ActivityIndicator color={colors.primary.DEFAULT} />
        </View>
      </Screen>
    );
  }

  if (bill.isError || proofs.isError) {
    return (
      <Screen back>
        <View className="gap-3 rounded-card border border-line bg-white p-4">
          <AppText className="text-sm text-muted">We couldn&apos;t load this bill.</AppText>
          <Button
            title="Try again"
            variant="outline"
            onPress={() => {
              void bill.refetch();
              void proofs.refetch();
            }}
          />
        </View>
      </Screen>
    );
  }

  const data = bill.data;
  const sent = proofs.data;
  const stage = GetBillStage(data, sent.filter((proof) => proof.review_status === "SUBMITTED").length);

  return (
    <Screen
      back
      hero={{
        eyebrow: `${data.unit_name} · ${FormatBillMonth(data)}`,
        title: FormatPeso(data.total_amount),
        subtitle: data.due_date ? `Due ${FormatDay(data.due_date)}` : undefined,
      }}
    >
      <View className="mt-2 gap-6">
        <BillStatusBadge stage={stage} />
        <Button title="Refresh bill" variant="outline" icon="refresh-cw" onPress={Reload} loading={bill.isRefetching} />

        {stage === "OVERDUE" ? (
          <Notice icon="alert-circle" tone="warm" title="This bill is past due">
            Pay your landlord as soon as you can, then send your proof of payment below.
          </Notice>
        ) : null}

        <Breakdown bill={data} />

        {stage === "PROOF_SENT" ? (
          <Notice icon="clock" tone="tint" title="Waiting for your landlord">
            Your landlord is checking your proof of payment. Your acknowledgment will appear here once
            they confirm it.
          </Notice>
        ) : null}

        {CanSubmitProof(data) ? (
          sent.length >= MAX_PROOFS_PER_BILL ? (
            <Notice icon="alert-circle" tone="warm" title="Proof limit reached">
              This bill already has {MAX_PROOFS_PER_BILL} payment proofs. Contact your landlord if you
              need to send another.
            </Notice>
          ) : (
            <PaymentProofForm bill={data} onSubmitted={Reload} again={sent.length > 0} />
          )
        ) : null}

        {stage === "PAID" ? (
          receipt.isPending ? (
            <ActivityIndicator color={colors.primary.DEFAULT} />
          ) : receipt.isError ? (
            <Button title="Retry acknowledgment" onPress={() => void receipt.refetch()} />
          ) : receipt.data ? (
            <ReceiptCard receipt={receipt.data} bill={data} />
          ) : (
            <Notice icon="file-text" tone="neutral" title="Acknowledgment not available yet">
              Your landlord confirmed this payment. Your payment acknowledgment will appear here once
              it&apos;s issued.
            </Notice>
          )
        ) : null}

        {sent.length > 0 ? <ProofList proofs={sent} /> : null}
      </View>
    </Screen>
  );
}

/** How the bill was computed: readings, kWh, rate, charge. */
function Breakdown({ bill }: { bill: Bill }) {
  return (
    <View className="gap-2.5 rounded-card border border-line bg-white p-4">
      <AppText weight="bold" className="mb-1 text-base text-ink">
        How this bill was computed
      </AppText>
      <Line label="Period" value={`${FormatDay(bill.period_start)} – ${FormatDay(bill.period_end)}`} />
      <Line label="Previous reading" value={`${Number(bill.previous_reading_kwh).toFixed(3)} kWh`} />
      <Line label="Current reading" value={`${Number(bill.current_reading_kwh).toFixed(3)} kWh`} />
      <Line label="Used" value={`${Number(bill.total_kwh).toFixed(3)} kWh`} />
      <Line label="Rate" value={formatRate(bill.rate_per_kwh)} />
      {bill.provider_rate_per_kwh !== null ? <Line label="Provider rate" value={formatRate(bill.provider_rate_per_kwh)} /> : null}
      {bill.overheads.map((item, index) => <Line key={index} label="Rate explanation" value={item.reason} />)}
      <Line label="Electricity charge" value={FormatPeso(bill.electricity_charge)} />
      <View className="mt-1 border-t border-line pt-3">
        <Line label="Total" value={FormatPeso(bill.total_amount)} strong />
      </View>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View className="flex-row justify-between gap-4">
      <AppText weight={strong ? "bold" : "regular"} className="text-sm text-muted">
        {label}
      </AppText>
      <AppText weight={strong ? "extrabold" : "semibold"} className="text-sm text-ink">
        {value}
      </AppText>
    </View>
  );
}

function Notice({
  icon,
  tone,
  title,
  children,
}: {
  icon: "clock" | "file-text" | "alert-circle";
  tone: "tint" | "neutral" | "warm";
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="flex-row gap-3 rounded-card border border-line bg-white p-4">
      <IconTile icon={icon} tone={tone} size="sm" round />
      <View className="flex-1 gap-1">
        <AppText weight="bold" className="text-base text-ink">
          {title}
        </AppText>
        <AppText className="text-sm leading-5 text-muted">{children}</AppText>
      </View>
    </View>
  );
}

/** The proofs already sent for this bill. */
function ProofList({ proofs }: { proofs: PaymentProof[] }) {
  return (
    <View className="gap-3">
      <AppText weight="bold" className="text-lg text-ink">
        Proof you sent
      </AppText>
      <View className="overflow-hidden rounded-card border border-line bg-white">
        {proofs.map((proof, index) => (
          <View
            key={proof.id}
            className={`flex-row items-center gap-3 p-4 ${index > 0 ? "border-t border-line" : ""}`}
          >
            <IconTile icon={proof.content_type === "application/pdf" ? "file" : "image"} size="sm" round />
            <View className="flex-1">
              <AppText weight="semibold" className="text-sm text-ink">
                {proof.content_type === "application/pdf" ? "PDF" : "Photo"} ·{" "}
                {Math.max(1, Math.round(proof.size_bytes / 1024))} KB
              </AppText>
              <AppText className="text-xs text-muted">
                Sent{" "}
                {new Date(proof.uploaded_at).toLocaleString("en-PH", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </AppText>
              {proof.review_status === "REJECTED" ? (
                <AppText className="text-xs text-danger">Rejected: {proof.rejection_note}</AppText>
              ) : proof.review_status === "APPROVED" ? (
                <AppText className="text-xs text-primary">Approved</AppText>
              ) : (
                <AppText className="text-xs text-muted">Waiting for review</AppText>
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
