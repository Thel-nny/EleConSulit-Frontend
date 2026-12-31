import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { api } from "../../lib/api";
import { colors } from "../../lib/colors";
import { errorMessage } from "../../lib/forms";
import { FormatDay, FormatPeso, ManilaToday } from "../../lib/TenantBills";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { DateField } from "../ui/DateField";

type OcrRecord = {
  id: string;
  captured_at: string;
  source: "DEVICE" | "FALLBACK_PHOTO";
  status: "ACCEPTED" | "FLAGGED" | "PENDING" | "REJECTED";
  extracted_kwh: string | null;
  corrected_kwh: string | null;
  confidence: string | null;
  flag_reason: string | null;
};

type ForecastRecord = {
  id: string;
  generated_at: string;
  period_start: string;
  period_end: string;
  status: "READY" | "INSUFFICIENT_DATA";
  consumption_to_date_kwh: string | null;
  projected_kwh: string | null;
  lower_php: string | null;
  upper_php: string | null;
};

type HistoryPage = { records: (OcrRecord | ForecastRecord)[]; next_cursor: string | null };
type Props = { propertyId: string; roomId: string; kind: "ocr" | "forecasts" };

function timestamp(value: string) {
  return new Date(value).toLocaleString("en-PH", {
    timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}

function Reading({ row }: { row: OcrRecord }) {
  const accepted = row.status === "ACCEPTED";
  return (
    <View className="gap-2 rounded-card border border-line bg-white p-5">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <AppText weight="semibold" className="text-[12px] text-muted">{timestamp(row.captured_at)}</AppText>
        <View className={`rounded-full px-3 py-1 ${accepted ? "bg-[#DEF4E9]" : "bg-peach-soft"}`}>
          <AppText weight="bold" className={`text-[12px] ${accepted ? "text-primary" : "text-[#A33313]"}`}>
            {row.status[0] + row.status.slice(1).toLowerCase()}
          </AppText>
        </View>
      </View>
      <AppText weight="extrabold" className="text-[21px] text-ink">
        {row.extracted_kwh === null ? "No value extracted" : `${row.extracted_kwh} kWh`}
      </AppText>
      <AppText className="text-[13px] text-muted">
        {row.source === "DEVICE" ? "Device camera" : "Fallback photo"} · {row.confidence === null ? "Confidence unavailable" : `${Number(row.confidence)}% OCR confidence`}
      </AppText>
      {row.corrected_kwh !== null && (
        <AppText weight="bold" className="text-[14px] text-primary">Corrected to {row.corrected_kwh} kWh</AppText>
      )}
      {row.flag_reason && <AppText className="text-[13px] text-body">Review flag · {row.flag_reason}</AppText>}
    </View>
  );
}

function Forecast({ row }: { row: ForecastRecord }) {
  const ready = row.status === "READY";
  return (
    <View className="gap-2 rounded-card border border-line bg-white p-5">
      <AppText weight="semibold" className="text-[12px] text-muted">Generated {timestamp(row.generated_at)}</AppText>
      <AppText weight="extrabold" className="text-[20px] text-ink">
        {!ready ? "Insufficient data" : row.lower_php !== null && row.upper_php !== null
          ? `${FormatPeso(row.lower_php)} – ${FormatPeso(row.upper_php)}` : "Cost range unavailable"}
      </AppText>
      <AppText className="text-[13px] text-body">
        {FormatDay(row.period_start)} – {FormatDay(row.period_end)}
      </AppText>
      <View className="mt-1 flex-row gap-2 rounded-field bg-surface p-3">
        <View className="flex-1 gap-1">
          <AppText className="text-[12px] text-muted">Used to date</AppText>
          <AppText weight="bold" className="text-[14px] text-primary-dark">
            {row.consumption_to_date_kwh === null ? "—" : `${row.consumption_to_date_kwh} kWh`}
          </AppText>
        </View>
        <View className="flex-1 gap-1">
          <AppText className="text-[12px] text-muted">Projected usage</AppText>
          <AppText weight="bold" className="text-[14px] text-primary-dark">
            {!ready || row.projected_kwh === null ? "—" : `${row.projected_kwh} kWh`}
          </AppText>
        </View>
      </View>
    </View>
  );
}

export function MeterHistory({ propertyId, roomId, kind }: Props) {
  const [through, setThrough] = useState("");
  const today = ManilaToday();
  const cutoff = through || today;
  const history = useInfiniteQuery({
    queryKey: ["landlord", "meter-history", propertyId, roomId, kind, cutoff],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ kind, through: cutoff });
      if (pageParam) params.set("cursor", pageParam);
      return api<HistoryPage>(`/v1/properties/${encodeURIComponent(propertyId)}/rooms/${encodeURIComponent(roomId)}/history?${params}`);
    },
    getNextPageParam: page => page.next_cursor,
    staleTime: 0,
  });
  const records = history.data?.pages.flatMap(page => page.records) ?? [];
  return (
    <View className="gap-3">
      <View className="flex-row items-end gap-4 rounded-card border border-line bg-white p-4">
        <View className="flex-1">
          <DateField label={kind === "ocr" ? "Captured through" : "Generated through"} value={cutoff} max={today} onChange={setThrough} />
        </View>
        <Pressable accessibilityRole="button" className="min-h-[44px] justify-center" onPress={() => through ? setThrough("") : void history.refetch()}>
          <AppText weight="bold" className="text-[13px] text-primary">{through ? "Reset" : "Refresh"}</AppText>
        </Pressable>
      </View>
      {history.isFetching && !history.isFetchingNextPage && <ActivityIndicator color={colors.primary.DEFAULT} />}
      {!history.isPending && !history.isError && !records.length && (
        <AppText className="py-5 text-center text-muted">
          No {kind === "ocr" ? "OCR readings" : "forecasts"} recorded{through ? ` through ${FormatDay(through)}` : " yet"}.
        </AppText>
      )}
      {records.map(row => "captured_at" in row ? <Reading key={row.id} row={row} /> : <Forecast key={row.id} row={row} />)}
      {history.isError && (
        <>
          <AppText accessibilityRole="alert" className="text-danger">{errorMessage(history.error)}</AppText>
          <Button title="Retry" onPress={() => void (history.isFetchNextPageError ? history.fetchNextPage() : history.refetch())} />
        </>
      )}
      {history.hasNextPage && !history.isError && (
        <Button variant="outline" title="Show older records" loading={history.isFetchingNextPage} onPress={() => void history.fetchNextPage()} />
      )}
    </View>
  );
}
