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
  type ReadingInput,
} from "../../lib/landlordBilling";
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
 * Route: /landlord/landlord-billing/new-bill?propertyId=…&cycleId=…[&unitId=…][&sendAll=1]
 * Loads the cycle, then its ESP32-CAM readings, then shows the form.
 */
export function BillingFormScreen() {
  const {
    propertyId = "",
    cycleId = "",
    unitId,
    sendAll,
  } = useLocalSearchParams<{ propertyId: string; cycleId: string; unitId?: string; sendAll?: string }>();

  // Same cache as the Billing tab, so this is usually instant.
  const cycles = useQuery({ queryKey: cycleKeys.list(propertyId), queryFn: () => getCycles(propertyId), enabled: !!propertyId });
  const cycle = cycles.data?.find((c) => c.id === cycleId);
  const readings = useQuery({
    queryKey: readingKeys.cycle(cycleId),
    queryFn: () => getCycleReadings(cycle!),
    enabled: !!cycle,
  });

  if (cycles.isPending || (cycle && readings.isPending)) {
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

  return <BillForm data={readings.data} startUnitId={unitId} sendAllMode={sendAll === "1"} />;
}

function BillForm({ data, startUnitId, sendAllMode }: { data: CycleReadings; startUnitId?: string; sendAllMode: boolean }) {
  const queryClient = useQueryClient();
  const firstUnsent = data.units.find((u) => u.bill_status !== "SENT") ?? data.units[0];
  const [unitId, setUnitId] = useState(
    data.units.some((u) => u.unit_id === startUnitId) ? startUnitId! : firstUnsent.unit_id,
  );
  // Rate, reasons and due date are the same for every room in the cycle.
  const [terms, setTerms] = useState<BillTerms>({
    providerRate: data.provider_rate ?? "",
    landlordRate: "",
    overheads: [],
    dueDate: "",
  });
  // Readings are per room; pre-filled from the ESP32 and kept when switching rooms.
  const [readings, setReadings] = useState<Record<string, ReadingInput>>(() =>
    Object.fromEntries(data.units.map((u) => [u.unit_id, readingInput(u)])),
  );
  const [preview, setPreview] = useState<BillPreview | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [toast, setToast] = useState("");

  const unit = data.units.find((u) => u.unit_id === unitId) ?? data.units[0];
  const reading = readings[unit.unit_id];
  const early = isEarly(data);
  const errors = checkBill(terms, reading, data.reading_date);
  const consumed = consumedKwh(reading);
  const ready = buildPreview(data, unit, terms, reading);
  const setTerm = (patch: Partial<BillTerms>) => setTerms((t) => ({ ...t, ...patch }));
  const setReading = (patch: Partial<ReadingInput>) =>
    setReadings((r) => ({ ...r, [unit.unit_id]: { ...r[unit.unit_id], ...patch } }));

  // Every unsent room's own bill (same rate and due date, its own reading), for "Send all".
  const unsent = data.units.filter((u) => u.bill_status !== "SENT");
  const allBills = unsent
    .map((u) => buildPreview(data, u, terms, readings[u.unit_id]))
    .filter((b): b is BillPreview => b !== null);
  const skipped = unsent.filter((u) => !allBills.some((b) => b.unit.unit_id === u.unit_id));
  const termsReady = !!toNumber(terms.landlordRate) && isDay(terms.dueDate) && terms.dueDate > data.reading_date;

  // After sending: reload readings so "Sent" shows here and on the Billing tab.
  const afterSend = (sentIds: string[], message: string) => {
    void queryClient.invalidateQueries({ queryKey: readingKeys.cycle(data.cycle_id) });
    setPreview(null);
    setConfirmAll(false);
    setToast(message);
    const next = unsent.find((u) => !sentIds.includes(u.unit_id));
    if (next) setUnitId(next.unit_id);
  };

  const issue = useMutation({
    mutationFn: (bill: BillPreview) => issueBill(data.cycle_id, bill),
    onSuccess: (_, bill) => afterSend([bill.unit.unit_id], `Bill sent to ${bill.unit.tenant_name}`),
  });
  const issueAll = useMutation({
    mutationFn: () => issueBills(data.cycle_id, allBills),
    onSuccess: (ids) => afterSend(ids, `${ids.length} ${ids.length === 1 ? "bill" : "bills"} sent`),
    // Some may have gone through before the failure: show them as sent.
    onError: () => void queryClient.invalidateQueries({ queryKey: readingKeys.cycle(data.cycle_id) }),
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
              Set your rate and due date once, then tap Send all bills. Each room is billed from its own camera
              reading, so every tenant gets a different amount.
            </AppText>
          </View>
        ) : null}

        {/* Room picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {data.units.map((u) => {
            const selected = u.unit_id === unit.unit_id;
            const done = u.bill_status === "SENT";
            return (
              <Pressable
                key={u.unit_id}
                onPress={() => setUnitId(u.unit_id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`${u.unit_name}${done ? ", bill sent" : ""}`}
                className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${selected ? "bg-primary" : "border border-line bg-white"}`}
              >
                {done ? <Feather name="check" size={14} color={selected ? colors.white : colors.primary.DEFAULT} /> : null}
                <AppText weight="bold" className={`text-sm ${selected ? "text-white" : "text-body"}`}>
                  {u.unit_name}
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
                {unit.unit_name} · {unit.tenant_contact}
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
                  {unit.tenant_name} can now see this bill in their app.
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
                  <ReadOnly label="Start date" value={FormatDay(data.start_date)} />
                  <ReadOnly
                    label={early ? "Billed until (today)" : "Cutoff date"}
                    value={FormatDay(data.reading_date)}
                  />
                </View>
                {early ? (
                  <View className="flex-row gap-3 rounded-field bg-accent-soft p-3">
                    <Feather name="clock" size={18} color={colors.primary.DEFAULT} />
                    <AppText className="flex-1 text-sm leading-5 text-body">
                      Billing early: the cutoff is {FormatDay(data.end_date)}. This bill uses the latest camera reading,
                      so it covers usage up to today.
                    </AppText>
                  </View>
                ) : null}
                {unit.reading_error ? (
                  <View className="flex-row gap-3 rounded-field bg-peach-soft p-3">
                    <Feather name="alert-triangle" size={18} color={colors.danger} />
                    <AppText className="flex-1 text-sm leading-5 text-body">
                      {unit.reading_error} Check the meter and type the reading in.
                    </AppText>
                  </View>
                ) : (
                  <View className="flex-row items-center gap-2">
                    <Feather name="camera" size={14} color={colors.faint} />
                    <AppText className="flex-1 text-xs text-faint">
                      Read by the meter camera (OCR)
                      {unit.captured_at ? ` on ${formatCapture(unit.captured_at)}` : ""}. Correct it if the photo was misread.
                    </AppText>
                  </View>
                )}
                <View className="flex-row gap-4">
                  <View className="flex-1">
                    <TextField
                      label="Previous (kWh)"
                      value={reading.previous}
                      onChangeText={(t) => setReading({ previous: decimalInput(t, 2) })}
                      keyboardType="decimal-pad"
                      maxLength={12}
                      error={errors.previous}
                    />
                  </View>
                  <View className="flex-1">
                    <TextField
                      label="Current (kWh)"
                      value={reading.current}
                      onChangeText={(t) => setReading({ current: decimalInput(t, 2) })}
                      keyboardType="decimal-pad"
                      maxLength={12}
                      placeholder={unit.current_kwh === null ? "Enter reading" : undefined}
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
                <TextField
                  label={`${data.provider} rate (₱ per kWh)`}
                  icon="zap"
                  value={terms.providerRate}
                  onChangeText={(t) => setTerm({ providerRate: decimalInput(t) })}
                  keyboardType="decimal-pad"
                  maxLength={10}
                  placeholder="12.3456"
                  error={errors.providerRate}
                />
                <TextField
                  label="My rate (₱ per kWh)"
                  icon="tag"
                  value={terms.landlordRate}
                  onChangeText={(t) => setTerm({ landlordRate: decimalInput(t) })}
                  keyboardType="decimal-pad"
                  maxLength={10}
                  placeholder="14.00"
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
                Fill in both readings, your rate and a due date to preview the bill.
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
        onSend={() => issueAll.mutate()}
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
