import { Feather } from "@expo/vector-icons";
import { Pressable, TextInput, View } from "react-native";
import { colors } from "../../lib/colors";
import { fonts } from "../../lib/fonts";
import {
  MAX_OVERHEADS,
  OVERHEAD_REASON_MAX,
  decimalInput,
  newOverhead,
  type OverheadCost,
} from "../../lib/landlordBilling";
import { AppText } from "../ui/AppText";

type Props = {
  rows: OverheadCost[];
  onChange: (rows: OverheadCost[]) => void;
};

/**
 * Up to 5 short reasons (20 characters each) that explain why the landlord's rate is
 * higher than the provider's. Each can carry an optional ₱/kWh amount.
 */
export function OverheadCostsInput({ rows, onChange }: Props) {
  const full = rows.length >= MAX_OVERHEADS;
  const update = (key: string, patch: Partial<OverheadCost>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <View className="gap-3">
      {rows.map((row, index) => (
        <View key={row.key} className="gap-2 rounded-field border border-line bg-white p-3">
          <View className="flex-row items-center justify-between">
            <AppText weight="bold" className="text-xs text-muted">
              Reason {index + 1}
            </AppText>
            <Pressable
              onPress={() => onChange(rows.filter((r) => r.key !== row.key))}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Remove reason ${index + 1}`}
              className="h-8 w-8 items-center justify-center rounded-full active:bg-surface"
            >
              <Feather name="trash-2" size={16} color={colors.danger} />
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2">
            <TextInput
              value={row.reason}
              onChangeText={(reason) => update(row.key, { reason })}
              maxLength={OVERHEAD_REASON_MAX}
              placeholder="e.g. Common area lights"
              placeholderTextColor={colors.faint}
              accessibilityLabel={`Reason ${index + 1}`}
              className="h-11 flex-1 rounded-field border border-line bg-surface px-3 text-[15px] text-ink"
              style={{ fontFamily: fonts.medium }}
            />
            <TextInput
              value={row.amount}
              onChangeText={(amount) => update(row.key, { amount: decimalInput(amount) })}
              keyboardType="decimal-pad"
              maxLength={8}
              placeholder="₱/kWh"
              placeholderTextColor={colors.faint}
              accessibilityLabel={`Amount for reason ${index + 1}, pesos per kWh, optional`}
              className="h-11 w-24 rounded-field border border-line bg-surface px-3 text-right text-[15px] text-ink"
              style={{ fontFamily: fonts.medium }}
            />
          </View>

          <AppText
            className={`text-right text-[11px] ${row.reason.length >= OVERHEAD_REASON_MAX ? "text-danger" : "text-faint"}`}
          >
            {row.reason.length}/{OVERHEAD_REASON_MAX}
          </AppText>
        </View>
      ))}

      <Pressable
        onPress={() => onChange([...rows, newOverhead()])}
        disabled={full}
        accessibilityRole="button"
        accessibilityLabel="Add a reason"
        accessibilityState={{ disabled: full }}
        className={`h-12 flex-row items-center justify-center gap-2 rounded-full border-[1.5px] border-dashed border-primary bg-white active:bg-primary-tint ${full ? "opacity-50" : ""}`}
      >
        <Feather name="plus" size={17} color={colors.primary.DEFAULT} />
        <AppText weight="bold" className="text-[15px] text-primary">
          {full ? `Maximum of ${MAX_OVERHEADS} reasons` : `Add a reason (${rows.length}/${MAX_OVERHEADS})`}
        </AppText>
      </Pressable>
    </View>
  );
}
