import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { billExportError, exportBill, type BillExportAction } from "../../../lib/billExport";
import { colors } from "../../../lib/colors";
import { FormatBillMonth, FormatDay, FormatPeso, GetTenantBill, type Bill } from "../../../lib/TenantBills";

export default function LandlordBillDetail() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const bill = useQuery({ queryKey: ["landlord", "bills", id], queryFn: () => GetTenantBill(id), enabled: !!id });
  const [working, setWorking] = useState<BillExportAction | null>(null);
  const [message, setMessage] = useState("");

  async function run(action: BillExportAction) {
    if (!bill.data) return;
    setWorking(action);
    setMessage("");
    try {
      await exportBill(bill.data, action);
      setMessage(action === "share" ? "Share menu opened for this bill version." : "Bill downloaded and opened.");
    } catch (error) {
      setMessage(billExportError(error));
    } finally {
      setWorking(null);
    }
  }

  if (bill.isPending) return <Screen back><ActivityIndicator color={colors.primary.DEFAULT} /></Screen>;
  if (bill.isError || !bill.data) {
    return <Screen back><View className="gap-3 rounded-card border border-line bg-white p-4"><AppText className="text-danger">This bill is unavailable or you do not have access.</AppText><Button title="Try again" variant="outline" onPress={() => void bill.refetch()} /></View></Screen>;
  }
  const data = bill.data;
  return (
    <Screen
      back
      hero={{ eyebrow: `${data.unit_name} · Version ${data.version}`, title: FormatPeso(data.total_amount), subtitle: FormatBillMonth(data) }}
      footer={<View className="gap-2"><Button title="Download PDF" icon="download" loading={working === "download"} disabled={!!working} onPress={() => void run("download")} /><Button title="Share PDF" icon="share-2" variant="outline" loading={working === "share"} disabled={!!working} onPress={() => void run("share")} />{message ? <AppText accessibilityLiveRegion="polite" className="text-center text-sm text-muted">{message}</AppText> : null}</View>}
    >
      <BillBreakdown bill={data} />
    </Screen>
  );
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
      <View className="rounded-card bg-primary-tint p-4"><AppText weight="bold" className="text-primary-dark">The PDF includes the previous and current meter-photo evidence stored with this bill&apos;s readings.</AppText></View>
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <View className="flex-row justify-between gap-4"><AppText weight={strong ? "bold" : "regular"} className="flex-1 text-sm text-muted">{label}</AppText><AppText weight={strong ? "extrabold" : "semibold"} className="max-w-[60%] text-right text-sm text-ink">{value}</AppText></View>;
}
