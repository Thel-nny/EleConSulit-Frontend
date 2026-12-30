import { useRef, useState } from "react";
import { Pressable, TextInput, View, type TextInputInstance } from "react-native";
import { fonts } from "../../lib/fonts";
import { AppText } from "./AppText";

const LENGTH = 6;

type Props = {
  value: string;
  onChange: (digits: string) => void;
  /** Called once all 6 digits are entered. */
  onComplete?: (digits: string) => void;
  error?: boolean;
};

/**
 * Six boxes for the emailed code. Really ONE hidden TextInput: that keeps paste and
 * the phone's "code from email/SMS" autofill working, which six inputs would break.
 */
export function CodeInput({ value, onChange, onComplete, error }: Props) {
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  function change(text: string) {
    const digits = text.replace(/\D/g, "").slice(0, LENGTH);
    onChange(digits);
    if (digits.length === LENGTH) onComplete?.(digits);
  }

  return (
    <Pressable onPress={() => input.current?.focus()} accessible={false}>
      <View className="flex-row justify-between gap-2">
        {Array.from({ length: LENGTH }, (_, i) => {
          const active = focused && i === Math.min(value.length, LENGTH - 1);
          const border = error ? "border-danger" : active ? "border-primary" : "border-line";
          return (
            <View
              key={i}
              className={`h-14 flex-1 items-center justify-center rounded-field border-2 bg-white ${border}`}
            >
              <AppText weight="bold" className="text-2xl text-ink">
                {value[i] ?? ""}
              </AppText>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={change}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={LENGTH}
        autoFocus
        accessibilityLabel="6-digit verification code"
        // Invisible but still focusable, so the boxes above act as its display.
        className="absolute h-full w-full opacity-0"
        style={{ fontFamily: fonts.regular }}
        caretHidden
      />
    </Pressable>
  );
}
