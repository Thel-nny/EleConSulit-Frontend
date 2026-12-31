import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { PropertyFormFields } from "../../../../components/landlord-property/PropertyFormFields";
import { AppText } from "../../../../components/ui/AppText";
import { Button } from "../../../../components/ui/Button";
import { Screen } from "../../../../components/ui/Screen";
import { cycleKeys } from "../../../../lib/billingCycles";
import { colors } from "../../../../lib/colors";
import { errorMessage } from "../../../../lib/forms";
import {
  type PropertyDetail,
  type PropertyErrors,
  type PropertyForm,
  checkProperty,
  editProperty,
  getProperty,
  keys,
  toPropertyInput,
} from "../../../../lib/landlordProperties";

/** "Edit Property Details" from a property's quick-actions menu (and the bolt on Billing). */
export default function EditProperty() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const property = useQuery({ queryKey: keys.property(id), queryFn: () => getProperty(id) });

  return (
    <Screen back>
      <View className="gap-1">
        <AppText weight="extrabold" accessibilityRole="header" className="text-[30px] leading-9 text-ink">
          Edit property details
        </AppText>
        <AppText className="text-[15px] text-muted">
          Billing changes apply to cycles prepared from now on, never to cycles already running.
        </AppText>
      </View>
      {property.isPending ? (
        <View className="mt-8">
          <ActivityIndicator color={colors.primary.DEFAULT} />
        </View>
      ) : property.isError ? (
        // 404 here also covers another landlord's property: the backend refuses it.
        <AppText className="mt-6 text-sm text-danger">{errorMessage(property.error)}</AppText>
      ) : (
        <EditForm property={property.data} />
      )}
    </Screen>
  );
}

function EditForm({ property }: { property: PropertyDetail }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PropertyForm>({
    name: property.name,
    address: property.address,
    contact: property.contact_number ?? "",
    provider: property.utility_provider,
    cutoffDay: property.cutoff_day ? String(property.cutoff_day) : "",
  });
  const [errors, setErrors] = useState<PropertyErrors>({});

  const save = useMutation({
    mutationFn: () => editProperty(property.id, toPropertyInput(form)),
    onSuccess: (saved) => {
      queryClient.setQueryData(keys.property(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: keys.properties });
      void queryClient.invalidateQueries({ queryKey: ["landlord", "rooms", property.id] });
      void queryClient.invalidateQueries({ queryKey: cycleKeys.list(saved.id) });
      if (router.canGoBack()) router.back();
      else router.replace("/landlord/landlord-home");
    },
  });

  function submit() {
    const found = checkProperty(form);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate();
  }

  return (
    <View className="mt-4 gap-6">
      <PropertyFormFields form={form} errors={errors} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
      {save.isError ? (
        <AppText className="text-sm text-danger" accessibilityRole="alert">
          {errorMessage(save.error)}
        </AppText>
      ) : null}
      <Button title="Save changes" icon="check" onPress={submit} loading={save.isPending} />
    </View>
  );
}
