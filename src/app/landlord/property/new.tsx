import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { PropertyFormFields } from "../../../components/landlord-property/PropertyFormFields";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { errorMessage } from "../../../lib/forms";
import {
  type PropertyErrors,
  type PropertyForm,
  checkProperty,
  keys,
  registerProperty,
  toPropertyInput,
} from "../../../lib/landlordProperties";

/** Opened by "+ Add" on Home. Saves the property under the signed-in landlord. */
export default function RegisterProperty() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PropertyForm>({ name: "", address: "", contact: "", provider: "MORE Power", cutoffDay: "" });
  const [errors, setErrors] = useState<PropertyErrors>({});

  const save = useMutation({
    mutationFn: registerProperty,
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: keys.properties });
      queryClient.setQueryData(keys.property(saved.id), saved);
      // Next natural step: add its rooms and submeters.
      router.replace(`/landlord/property/${saved.id}/rooms`);
    },
  });

  function submit() {
    const found = checkProperty(form);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate(toPropertyInput(form));
  }

  return (
    <Screen
      back
      footer={<Button title="Register property" icon="check" onPress={submit} loading={save.isPending} />}
    >
      <View className="gap-1">
        <AppText weight="extrabold" accessibilityRole="header" className="text-[30px] leading-9 text-ink">
          Register a property
        </AppText>
        <AppText className="text-[15px] text-muted">You can add rooms and submeters next.</AppText>
      </View>
      <View className="mt-4">
        <PropertyFormFields form={form} errors={errors} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
      </View>
      {save.isError ? (
        <AppText className="mt-4 text-sm text-danger" accessibilityRole="alert">
          {errorMessage(save.error)}
        </AppText>
      ) : null}
    </Screen>
  );
}
