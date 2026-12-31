import { useQuery } from "@tanstack/react-query";
import { Pressable, View } from "react-native";
import {
  type PropertyErrors,
  type PropertyForm,
  describeCutoff,
  getProviders,
  keys,
} from "../../lib/landlordProperties";
import { AppText } from "../ui/AppText";
import { TextField } from "../ui/TextField";

type Props = {
  form: PropertyForm;
  errors: PropertyErrors;
  onChange: (patch: Partial<PropertyForm>) => void;
};

function Section({ title, hint }: { title: string; hint: string }) {
  return (
    <View className="mt-2 gap-0.5">
      <AppText weight="extrabold" className="text-lg text-ink">
        {title}
      </AppText>
      <AppText className="text-sm text-muted">{hint}</AppText>
    </View>
  );
}

/** Property details + billing settings. Used by "Register property" and "Edit property details". */
export function PropertyFormFields({ form, errors, onChange }: Props) {
  // Providers the admin keeps rates for. Typing another name is allowed; it just has no rate yet.
  const providers = useQuery({ queryKey: keys.providers, queryFn: getProviders });
  const day = Number(form.cutoffDay);

  return (
    <View className="gap-5">
      <Section title="Property details" hint="How tenants and you will recognise this place." />
      <TextField
        label="Property name"
        icon="home"
        value={form.name}
        onChangeText={(name) => onChange({ name })}
        placeholder="Casa Verde"
        maxLength={120}
        error={errors.name}
      />
      <TextField
        label="Address"
        icon="map-pin"
        value={form.address}
        onChangeText={(address) => onChange({ address })}
        placeholder="Jaro, Iloilo City"
        maxLength={255}
        error={errors.address}
      />
      <TextField
        label="Contact number (optional)"
        icon="phone"
        value={form.contact}
        onChangeText={(contact) => onChange({ contact })}
        placeholder="0917 123 4567"
        keyboardType="phone-pad"
        maxLength={20}
        error={errors.contact}
      />

      <Section title="Billing settings" hint="Every new billing cycle is prepared from these." />
      <TextField
        label="Electricity provider"
        icon="zap"
        value={form.provider}
        onChangeText={(provider) => onChange({ provider })}
        placeholder="MORE Power"
        maxLength={80}
        error={errors.provider}
      />
      {providers.data?.length ? (
        <View className="-mt-2 flex-row flex-wrap gap-2">
          {providers.data.map((p) => {
            const selected = p.toLowerCase() === form.provider.trim().toLowerCase();
            return (
              <Pressable
                key={p}
                onPress={() => onChange({ provider: p })}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Use ${p}`}
                className={`rounded-full px-3.5 py-1.5 ${selected ? "bg-primary" : "border border-line bg-white"}`}
              >
                <AppText weight="bold" className={`text-[13px] ${selected ? "text-white" : "text-body"}`}>
                  {p}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <TextField
        label="Cutoff day of the month"
        icon="calendar"
        value={form.cutoffDay}
        onChangeText={(cutoffDay) => onChange({ cutoffDay: cutoffDay.replace(/\D/g, "") })}
        placeholder="30"
        keyboardType="number-pad"
        maxLength={2}
        error={errors.cutoffDay}
      />
      {!errors.cutoffDay && day >= 1 && day <= 31 ? (
        <AppText className="-mt-2 text-sm text-muted">{describeCutoff(day)}</AppText>
      ) : null}
    </View>
  );
}
