import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { cycleKeys, cycleTitle, getCycles } from "../../lib/billingCycles";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import {
  buildPreview,
  checkBill,
  consumedKwh,
  decimalInput,
  isLandlordRateInput,
  validLandlordRate,
  formatCapture,
  formatKwh,
  getCycleReadings,
  isDay,
  isEarly,
  issueBill,
  issueBills,
  needsRateReason,
  readingInput,
  readingKeys,
  toNumber,
  type BillPreview,
  type BillTerms,
  type CycleReadings,
} from "../../lib/landlordBilling";
import { useCycleRate } from "../../lib/useCycleRate";
import { FormatDay } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { dayAfter } from "../../lib/dates";
import { Button } from "../ui/Button";
import { DateField } from "../ui/DateField";
import { IconTile } from "../ui/IconTile";
import { Screen } from "../ui/Screen";
import { TextField } from "../ui/TextField";
import { BillPreviewModal } from "./BillPreviewModal";
import { OverheadCostsInput } from "./OverheadCostsInput";
import { SendAllBillsModal } from "./SendAllBillsModal";

/**
 * Route: /landlord/landlord-billing/new-bill?propertyId=…&cycleId=…[&assignmentId=…][&sendAll=1]
 * Loads the cycle, then its ESP32-CAM readings, then shows the form.
 */
export function BillingFormScreen() {
  const {
    propertyId = "",
    cycleId = "",
    assignmentId,
    unitId,
    sendAll,
  } = useLocalSearchParams<{ propertyId: string; cycleId: string; assignmentId?: string; unitId?: string; sendAll?: string }>();

  // Same cache as the Billing tab, so this is usually instant.
  const cycles = useQuery({ queryKey: cycleKeys.list(propertyId), queryFn: () => getCycles(propertyId), enabled: !!propertyId });
  const rate = useCycleRate(cycleId);
  const cycle = cycles.data?.find((c) => c.id === cycleId);
  const readings = useQuery({
    queryKey: readingKeys.cycle(cycleId),
    queryFn: () => getCycleReadings(cycle!),
    enabled: !!cycle,
  });

  if (rate.isPending || cycles.isPending || (cycle && readings.isPending)) {
    return (
      <Screen back>
        <View className="items-center gap-3 py-12">
          <ActivityIndicator color={colors.primary.DEFAULT} />
          <AppText className="text-sm text-muted">Getting the submeter readings…</AppText>
        </View>
      </Screen>
    );
  }

  if (cycles.isError || readings.isError) {
    return (
      <Screen back>
        <StateCard icon="wifi-off" title="Readings didn't load">
          <AppText className="text-sm leading-5 text-muted">{errorMessage(cycles.error ?? readings.error)}</AppText>
          <Button
            title="Try again"
            variant="outline"
            icon="refresh-cw"
            onPress={() => void (cycles.isError ? cycles.refetch() : readings.refetch())}
          />
        </StateCard>
      </Screen>
    );
  }

  if (!cycle || !readings.data) {
    return (
      <Screen back>
        <StateCard icon="alert-circle" title="Billing cycle not found">
          <AppText className="text-sm leading-5 text-muted">It may have been closed or removed. Go back and pick another cycle.</AppText>
        </StateCard>
      </Screen>
    );
  }

  if (readings.data.units.length === 0) {
    return (
      <Screen back>
        <StateCard icon="grid" title="No rooms to bill">
          <AppText className="text-sm leading-5 text-muted">
            No room in this property has a tenant and a submeter yet. Add them from the Home tab.
          </AppText>
        </StateCard>
      </Screen>
    );
  }

  // Older links only identified the room. Resolve them only for an unambiguous tenancy.
  const candidates = readings.data.units.filter(u =>
    (!unitId || u.unit_id === unitId) && (!assignmentId || u.assignment_id === assignmentId)
  );
  if ((unitId || assignmentId) && candidates.length !== 1) {
    return <Screen back><AppText>Tenancy unavailable. Choose a room again.</AppText></Screen>;
  }

  return <BillForm key={cycleId} initialRate={rate.data ?? ""} data={readings.data} startAssignmentId={unitId || assignmentId ? candidates[0].assignment_id : undefined} sendAllMode={sendAll === "1"} />;
}

function BillForm({ initialRate, data, startAssignmentId, sendAllMode }: { initialRate: string; data: CycleReadings; startAssignmentId?: string; sendAllMode: boolean }) {
  const queryClient = useQueryClient();
  const firstUnsent = data.units.find((u) => u.bill_status !== "SENT") ?? data.units[0];
  const [assignmentId, setAssignmentId] = useState(
    data.units.some((u) => u.assignment_id === startAssignmentId) ? startAssignmentId! : firstUnsent.assignment_id,
  );
  // Rate, reasons and due date are the same for every room in the cycle.
  const [enteredTerms, setTerms] = useState<Omit<BillTerms, "providerRate">>({
    landlordRate: initialRate,
    overheads: [],
    dueDate: "",
  });
  const terms = { ...enteredTerms, providerRate: data.provider_rate ?? "" };
  const [previousOverrides, setPreviousOverrides] = useState<Record<string, string>>({});
  const [currentOverrides, setCurrentOverrides] = useState<Record<string, string>>({});
  const readingsFor = (room: CycleReadings["units"][number]) => {
    const fetched = readingInput(room);
    return {
      previous: previousOverrides[room.assignment_id] ?? fetched.previous,
      current: currentOverrides[room.assignment_id] ?? fetched.current,
    };
  };
  const [preview, setPreview] = useState<BillPreview | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [toast, setToast] = useState("");

  const unit = data.units.find((u) => u.assignment_id === assignmentId) ?? data.units[0];
  const reading = readingsFor(unit);
  const early = isEarly(data);
  const errors = checkBill(terms, reading, data.reading_date);
  const consumed = consumedKwh(reading);
  const ready = buildPreview(data, unit, terms, reading);
  const setTerm = (patch: Partial<typeof enteredTerms>) => setTerms((t) => ({ ...t, ...patch }));

  // Every unsent room's own bill (same rate and due date, its own reading), for "Send all".
  const unsent = data.units.filter((u) => u.bill_status !== "SENT");
  const allBills = unsent
    .map((u) => buildPreview(data, u, terms, readingsFor(u)))
    .filter((b): b is BillPreview => b !== null);
  const skipped = unsent.filter((u) => !allBills.some((b) => b.unit.assignment_id === u.assignment_id));
  const termsReady = validLandlordRate(terms.landlordRate) && isDay(terms.dueDate) && terms.dueDate > data.reading_date;

  // After sending: reload readings so "Sent" shows here and on the Billing tab.
  const afterSend = (sentIds: string[], message: string) => {
    void queryClient.invalidateQueries({ queryKey: readingKeys.cycle(data.cycle_id) });
    void queryClient.invalidateQueries({ queryKey: ["landlord", "bills"] });
    void queryClient.invalidateQueries({ queryKey: ["landlord", "billing-periods"] });
    setPreview(null);
    setConfirmAll(false);
    setToast(message);
    const next = unsent.find((u) => !sentIds.includes(u.assignment_id));
    if (next) setAssignmentId(next.assignment_id);
  };

  const issue = useMutation({
    mutationFn: (bill: BillPreview) => issueBill(data.cycle_id, bill),
    onSuccess: (_, bill) => afterSend([bill.unit.assignment_id], `Bill sent to ${bill.unit.tenant_name}`),
  });
  const issueAll = useMutation({
    mutationFn: (submitted: BillPreview[]) => issueBills(data.cycle_id, submitted),
    // All or nothing on the server: on failure no bill was sent.
    onSuccess: (_, submitted) =>
      afterSend(
        submitted.map((b) => b.unit.assignment_id),
        `${submitted.length} ${submitted.length === 1 ? "bill" : "bills"} sent`,
      ),
  });

  // Hide the confirmation after a few seconds.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const isIssued = unit.bill_status === "SENT";

  return (
    <Screen
      back
      footer={
        <>
          {toast ? (
            <Animated.View entering={FadeInDown} exiting={FadeOut} accessibilityLiveRegion="polite">
              <View className="flex-row items-center gap-3 rounded-field bg-primary-dark px-4 py-3">
                <Feather name="check-circle" size={18} color={colors.glow.DEFAULT} />
                <AppText weight="bold" className="flex-1 text-sm text-white">
                  {toast}
                </AppText>
              </View>
            </Animated.View>
          ) : null}
          {isIssued ? null : (
            <Button
              title={`Preview ${unit.unit_name}'s Bill`}
              icon="eye"
              onPress={() => {
                issue.reset();
                setPreview(ready);
              }}
              disabled={!ready}
            />
          )}
          {unsent.length > 0 ? (
            <Button
              title={allBills.length > 0 ? `Send all bills (${allBills.length})` : "Send all bills"}
              icon="send"
              variant={isIssued ? "primary" : "outline"}
              onPress={() => {
                issueAll.reset();
                setConfirmAll(true);
              }}
              disabled={!termsReady || allBills.length === 0}
            />
          ) : null}
        </>
      }
    >
      <View className="gap-6">
        <View className="gap-1">
          <AppText weight="bold" className="text-xs uppercase tracking-[2px] text-primary">
            {cycleTitle(data)}
          </AppText>
          <AppText weight="extrabold" accessibilityRole="header" className="text-[30px] leading-9 text-ink">
            {sendAllMode ? "Send bills" : "Create a bill"}
          </AppText>
        </View>

        {sendAllMode ? (
          <View className="flex-row gap-3 rounded-field bg-accent-soft p-3">
            <Feather name="info" size={18} color={colors.primary.DEFAULT} />
            <AppText className="flex-1 text-sm leading-5 text-body">
              Set your rate and due date once, then tap Send all bills. Check each room before sending.
            </AppText>
          </View>
        ) : null}

        {/* Room picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {data.units.map((u) => {
            const selected = u.assignment_id === unit.assignment_id;
            const done = u.bill_status === "SENT";
            return (
              <Pressable
                key={u.assignment_id}
                onPress={() => setAssignmentId(u.assignment_id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`${u.unit_name}${done ? ", bill sent" : ""}`}
                className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${selected ? "bg-primary" : "border border-line bg-white"}`}
              >
                {done ? <Feather name="check" size={14} color={selected ? colors.white : colors.primary.DEFAULT} /> : null}
                <AppText weight="bold" className={`text-sm ${selected ? "text-white" : "text-body"}`}>
                  {u.unit_name}{data.units.some(other => other !== u && other.unit_id === u.unit_id) ? " - " + u.tenant_name : ""}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Unit & tenant (read-only) */}
        <Card>
          <View className="flex-row items-center gap-3">
            <IconTile icon="user" round />
            <View className="flex-1">
              <AppText weight="extrabold" className="text-base text-ink">
                {unit.tenant_name}
              </AppText>
              <AppText className="text-sm text-muted">
                {unit.unit_name} · {unit.tenant_contact ?? "No mobile number"}
              </AppText>
            </View>
          </View>
        </Card>

        {isIssued ? (
          <Card>
            <View className="flex-row items-center gap-3">
              <IconTile icon="check-circle" tone="solid" round />
              <View className="flex-1">
                <AppText weight="bold" className="text-base text-ink">
                  Bill sent
                </AppText>
                <AppText className="text-sm text-muted">
                  Bill issued for {unit.tenant_name}.
                </AppText>
              </View>
            </View>
          </Card>
        ) : (
          <>
            {/* Period & readings */}
            <View className="gap-3">
              <SectionTitle title="Billing period & readings" />
              <Card>
                <View className="flex-row gap-4">
                  <ReadOnly label="Start date" value={FormatDay(unit.period_start ?? data.start_date)} />
                  <ReadOnly
                    label="Billed through"
                    value={FormatDay(unit.period_end ?? data.reading_date)}
                  />
                </View>
                {early ? (
                  <View className="flex-row gap-3 rounded-field bg-accent-soft p-3">
                    <Feather name="clock" size={18} color={colors.primary.DEFAULT} />
                    <AppText className="flex-1 text-sm leading-5 text-body">
                      Billing early: the cutoff is {FormatDay(data.end_date)}. This bill covers usage through {FormatDay(unit.period_end ?? data.reading_date)}.
                    </AppText>
                  </View>
                ) : null}
                {reading.current && toNumber(reading.current) !== unit.current_kwh ? (
                  <AppText className="text-sm text-muted">This manual reading will be recorded when you send the bill.</AppText>
                ) : unit.reading_error ? (
                  <View className="flex-row gap-3 rounded-field bg-peach-soft p-3">
                    <Feather name="alert-triangle" size={18} color={colors.danger} />
                    <AppText className="flex-1 text-sm leading-5 text-body">
                      {unit.reading_error} {unit.bill_status === "PENDING_READING"
                        ? "Refresh draft readings from Billing after review."
                        : "Check the meter and enter the reading manually or wait for the camera."}
                    </AppText>
                  </View>
                ) : (
                  <View className="flex-row items-center gap-2">
                    <Feather name="camera" size={14} color={colors.faint} />
                    <AppText className="flex-1 text-xs text-faint">
                      Read by the meter camera (OCR)
                      {unit.captured_at ? ` on ${formatCapture(unit.captured_at)}` : ""}.
                    </AppText>
                  </View>
                )}
                <View className="flex-row gap-4">
                  <View className="flex-1">
                    <TextField
                      label="Previous (kWh)"
                      editable={unit.bill_status === "NOT_SENT"}
                      value={reading.previous}
                      onChangeText={(t) => setPreviousOverrides((values) => ({ ...values, [unit.assignment_id]: decimalInput(t, 3) }))}
                      keyboardType="decimal-pad"
                      maxLength={12}
                      error={errors.previous}
                    />
                  </View>
                  <View className="flex-1">
                    <TextField
                      label="Current (kWh)"
                      editable={unit.bill_status === "NOT_SENT"}
                      value={reading.current}
                      onChangeText={(t) => setCurrentOverrides((values) => ({ ...values, [unit.assignment_id]: decimalInput(t, 3) }))}
                      keyboardType="decimal-pad"
                      maxLength={13}
                      error={errors.current}
                    />
                  </View>
                </View>
                <View className="flex-row items-center justify-between rounded-field bg-primary-tint px-4 py-3">
                  <AppText weight="bold" className="text-sm text-primary-dark">
                    Total consumed
                  </AppText>
                  <AppText weight="extrabold" className="text-lg text-ink">
                    {consumed === null ? "—" : formatKwh(consumed)}
                  </AppText>
                </View>
              </Card>
            </View>

            {/* Rates */}
            <View className="gap-3">
              <SectionTitle title="Rates" hint="These apply to every room in this cycle." />
              <Card>
                <ReadOnly
                  label={`${data.provider} rate`}
                  value={data.provider_rate === null ? "Rate not available" : `₱${data.provider_rate} / kWh`}
                />
                <TextField
                  label="Landlord rate (₱ per kWh)"
                  icon="tag"
                  value={terms.landlordRate}
                  onChangeText={(text) => {
                    if (isLandlordRateInput(text)) setTerm({ landlordRate: text });
                  }}
                  keyboardType="decimal-pad"
                  placeholder="12.34"
                  error={errors.landlordRate}
                />
                {needsRateReason(terms) ? (
                  <View className="flex-row gap-3 rounded-field bg-accent-soft p-3">
                    <Feather name="info" size={18} color={colors.primary.DEFAULT} />
                    <AppText className="flex-1 text-sm leading-5 text-body">
                      Your rate is higher than {data.provider}&apos;s. You can add up to 5 short reasons below so your
                      tenants understand the difference.
                    </AppText>
                  </View>
                ) : null}
              </Card>
            </View>

            {/* Overheads */}
            <View className="gap-3">
              <SectionTitle title="Overhead costs (optional)" hint="Shown on the bill to explain your rate." />
              <OverheadCostsInput rows={terms.overheads} onChange={(overheads) => setTerm({ overheads })} />
            </View>

            {/* Due date */}
            <View className="gap-3">
              <SectionTitle title="Due date" />
              <Card>
                <DateField
                  label="Pay on or before"
                  value={terms.dueDate}
                  onChange={(dueDate) => setTerm({ dueDate })}
                  min={dayAfter(data.reading_date)}
                  error={errors.dueDate}
                />
              </Card>
            </View>

            {!ready ? (
              <AppText className="text-center text-xs text-faint">
                A bill preview requires both meter readings, your rate, and a due date.
              </AppText>
            ) : null}
          </>
        )}
      </View>

      <BillPreviewModal
        bill={preview}
        onEdit={() => setPreview(null)}
        onIssue={() => preview && issue.mutate(preview)}
        issuing={issue.isPending}
        error={issue.isError ? errorMessage(issue.error) : undefined}
      />
      <SendAllBillsModal
        visible={confirmAll}
        bills={allBills}
        skipped={skipped}
        onCancel={() => setConfirmAll(false)}
        onSend={() => issueAll.mutate(allBills)}
        sending={issueAll.isPending}
        error={issueAll.isError ? errorMessage(issueAll.error) : undefined}
      />
    </Screen>
  );
}

// ---- Small building blocks ---------------------------------------------------------------

function Card({ children }: { children: ReactNode }) {
  return <View className="gap-4 rounded-card border border-line bg-white p-4">{children}</View>;
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <View className="gap-0.5">
      <AppText weight="extrabold" accessibilityRole="header" className="text-lg text-ink">
        {title}
      </AppText>
      {hint ? <AppText className="text-[13px] text-muted">{hint}</AppText> : null}
    </View>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-1">
      <AppText weight="bold" className="text-xs text-muted">
        {label}
      </AppText>
      <AppText weight="semibold" className="text-[15px] text-ink">
        {value}
      </AppText>
    </View>
  );
}

function StateCard({ icon, title, children }: { icon: "wifi-off" | "alert-circle" | "grid"; title: string; children: ReactNode }) {
  return (
    <View className="items-center gap-3 rounded-card border border-line bg-white p-6">
      <IconTile icon={icon} tone="warm" round />
      <AppText weight="bold" className="text-base text-ink">
        {title}
      </AppText>
      <View className="w-full gap-3">{children}</View>
    </View>
  );
}
