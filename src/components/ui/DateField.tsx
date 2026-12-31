import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../lib/colors";
import { daysInMonth, firstWeekday, isoDay, monthTitle, splitDay, toMDY } from "../../lib/dates";
import { AppText } from "./AppText";
import { Sheet } from "./Sheet";

type Props = {
  label: string;
  /** "YYYY-MM-DD", or "" for none. */
  value: string;
  onChange: (iso: string) => void;
  /** Earliest / latest day that can be picked, "YYYY-MM-DD". */
  min?: string;
  max?: string;
  error?: string;
  disabled?: boolean;
};

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

/** A date input: shows MM-DD-YYYY, and tapping it opens a calendar. Same look as TextField. */
export function DateField({ label, value, onChange, min, max, error, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const shown = toMDY(value);

  return (
    <View className="gap-1">
      <AppText weight="bold" className="text-xs text-muted">
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}${shown ? `, ${shown}` : ", not set"}. Open calendar`}
        accessibilityState={{ disabled: !!disabled }}
        className={`h-12 flex-row items-center gap-3 ${disabled ? "opacity-60" : ""}`}
      >
        <Feather name="calendar" size={18} color={error ? colors.danger : colors.faint} />
        <AppText weight="medium" className={`flex-1 text-base ${shown ? "text-ink" : "text-faint"}`}>
          {shown || "MM-DD-YYYY"}
        </AppText>
        {disabled ? null : <Feather name="chevron-down" size={18} color={colors.faint} />}
      </Pressable>
      <View className={`h-0.5 w-full ${error ? "bg-danger" : "bg-line"}`} />
      {error ? (
        <AppText className="mt-1 text-sm text-danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}

      <Sheet visible={open} onClose={() => setOpen(false)} closeLabel="Close calendar">
        <Calendar
          title={label}
          value={value}
          min={min}
          max={max}
          onPick={(iso) => {
            onChange(iso);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </Sheet>
    </View>
  );
}

function Calendar({
  title,
  value,
  min,
  max,
  onPick,
  onCancel,
}: {
  title: string;
  value: string;
  min?: string;
  max?: string;
  onPick: (iso: string) => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  // Start on the picked month, else the earliest allowed one, else this month.
  const start = splitDay(value) ?? splitDay(min && min > today ? min : today)!;
  const [view, setView] = useState({ year: start.year, month: start.month });

  const move = (step: number) =>
    setView(({ year, month }) => {
      const m = month + step;
      return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    });

  // Blank cells before the 1st, then the days; padded to full weeks.
  const blanks = firstWeekday(view.year, view.month);
  const count = daysInMonth(view.year, view.month);
  const cells: (number | null)[] = [...Array(blanks).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const outside = (iso: string) => (!!min && iso < min) || (!!max && iso > max);
  const prevBlocked = !!min && isoDay(view.year, view.month, 1) <= min;
  const nextBlocked = !!max && isoDay(view.year, view.month, count) >= max;

  return (
    <View className="gap-3 rounded-t-[28px] bg-white px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
      <View className="h-1 w-10 self-center rounded-full bg-line" />
      <AppText weight="bold" className="text-xs text-muted">
        {title}
      </AppText>

      <View className="flex-row items-center justify-between">
        <NavButton icon="chevron-left" label="Previous month" onPress={() => move(-1)} disabled={prevBlocked} />
        <AppText weight="extrabold" accessibilityRole="header" className="text-lg text-ink">
          {monthTitle(view.year, view.month)}
        </AppText>
        <NavButton icon="chevron-right" label="Next month" onPress={() => move(1)} disabled={nextBlocked} />
      </View>

      <View className="flex-row">
        {WEEKDAYS.map((d, i) => (
          <AppText key={i} weight="bold" className="flex-1 text-center text-xs text-faint">
            {d}
          </AppText>
        ))}
      </View>

      <View className="gap-1">
        {weeks.map((week, w) => (
          <View key={w} className="flex-row">
            {week.map((day, i) => {
              if (day === null) return <View key={i} className="h-11 flex-1" />;
              const iso = isoDay(view.year, view.month, day);
              const selected = iso === value;
              const isToday = iso === today;
              const off = outside(iso);
              return (
                <View key={i} className="h-11 flex-1 items-center justify-center">
                  <Pressable
                    onPress={() => onPick(iso)}
                    disabled={off}
                    accessibilityRole="button"
                    accessibilityLabel={toMDY(iso)}
                    accessibilityState={{ selected, disabled: off }}
                    className={`h-10 w-10 items-center justify-center rounded-full ${
                      selected ? "bg-primary" : isToday ? "border border-primary" : "active:bg-primary-tint"
                    }`}
                  >
                    <AppText
                      weight={selected || isToday ? "bold" : "medium"}
                      className={`text-[15px] ${selected ? "text-white" : off ? "text-line" : "text-ink"}`}
                    >
                      {day}
                    </AppText>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        className="mt-1 h-12 items-center justify-center rounded-full border-[1.5px] border-primary active:bg-primary-tint"
      >
        <AppText weight="bold" className="text-base text-primary">
          Cancel
        </AppText>
      </Pressable>
    </View>
  );
}

function NavButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: "chevron-left" | "chevron-right";
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      className={`h-10 w-10 items-center justify-center rounded-full border border-line active:bg-surface ${disabled ? "opacity-40" : ""}`}
    >
      <Feather name={icon} size={18} color={colors.ink} />
    </Pressable>
  );
}
