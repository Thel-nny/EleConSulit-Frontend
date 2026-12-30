import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import { DashboardOverview } from "../../../components/landlord-home/DashboardOverview";
import { PropertyActionsSheet } from "../../../components/landlord-home/PropertyActionsSheet";
import { PropertyCard } from "../../../components/landlord-home/PropertyCard";
import { TopHeader } from "../../../components/landlord-home/TopHeader";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { colors } from "../../../lib/colors";
import { fonts } from "../../../lib/fonts";
import { errorMessage } from "../../../lib/forms";
import { pendingRequests } from "../../../lib/joinRequests";
import { greetingFor } from "../../../lib/landlordDashboard";
import { getProperties, keys, type PropertySummary } from "../../../lib/landlordProperties";
import { useSession } from "../../../lib/session";

export default function LandlordHome() {
  const { me } = useSession();
  const requests = useQuery(pendingRequests);
  const properties = useQuery({ queryKey: keys.properties, queryFn: getProperties });
  const [search, setSearch] = useState<string | null>(null);
  const [selected, setSelected] = useState<PropertySummary | null>(null);
  const name = me?.display_name?.trim().split(/\s+/)[0] || "Landlord";
  const term = search?.trim().toLowerCase() ?? "";
  const matches = properties.data?.filter(p => `${p.name} ${p.address}`.toLowerCase().includes(term));

  function manageRooms(property: PropertySummary) {
    setSelected(null);
    router.push(`/landlord/property/${property.id}/rooms`);
  }

  return (
    <Screen aboveTabs>
      <View className="-mx-[2px] gap-[15px]">
        <TopHeader hasNotifications={!!requests.data?.length} onPressNotifications={() => router.push("/landlord/requests")} />
        <View className="mt-1 gap-2">
          <AppText weight="bold" className="text-[10px] uppercase tracking-[1.5px] text-primary">
            Landlord dashboard
          </AppText>
          <AppText weight="extrabold" accessibilityRole="header" className="text-[39px] leading-[42px] tracking-[-1px] text-ink">
            {greetingFor(new Date())},{"\n"}{name}
          </AppText>
        </View>
        {properties.isPending && <ActivityIndicator accessibilityLabel="Loading properties" color={colors.primary.DEFAULT} />}
        {properties.isError && (
          <>
            <AppText accessibilityRole="alert" className="text-danger">{errorMessage(properties.error)}</AppText>
            <Button title="Retry properties" variant="outline" onPress={() => void properties.refetch()} />
          </>
        )}
        {properties.data && (
          <>
            <DashboardOverview properties={properties.data} />
            <View className="flex-row items-center justify-between">
              <View className="flex-1 gap-0.5">
                <AppText weight="extrabold" className="text-[15px] text-ink">My properties</AppText>
                <AppText className="text-[11px] text-muted">
                  {properties.data.length ? "Tap a property to manage its rooms" : "Add your first property to start managing rooms"}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={search === null ? "Search properties" : "Close search"}
                onPress={() => setSearch(search === null ? "" : null)}
                className="h-[44px] w-[44px] items-center justify-center rounded-full border border-line bg-white active:bg-primary-tint"
              >
                <Feather name={search === null ? "search" : "x"} size={16} color={colors.primary.dark} />
              </Pressable>
            </View>
            {search !== null && (
              <TextInput
                autoFocus
                accessibilityLabel="Search by property name or address"
                placeholder="Search by name or address"
                placeholderTextColor={colors.muted}
                value={search}
                onChangeText={setSearch}
                style={{ fontFamily: fonts.medium }}
                className="rounded-field border border-line bg-white px-4 py-3 text-ink"
              />
            )}
            {term && !matches?.length ? <AppText className="text-muted">No matching properties.</AppText> : null}
            <View className="flex-row flex-wrap justify-between gap-y-3">
              {matches?.map((property, index) => (
                <PropertyCard key={property.id} property={property} dark={index % 2 === 1} onPress={manageRooms} onPressActions={setSelected} />
              ))}
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push("/landlord/property/new")} className="items-center py-4 active:opacity-60">
              <AppText weight="bold" className="text-[13px] text-primary-dark">
                {properties.data.length ? "Add more properties" : "Add a property"}
              </AppText>
            </Pressable>
          </>
        )}
      </View>
      <PropertyActionsSheet
        property={selected}
        onClose={() => setSelected(null)}
        onManageRooms={manageRooms}
        onEditDetails={({ id }) => {
          setSelected(null);
          router.push(`/landlord/property/${id}/edit`);
        }}
      />
    </Screen>
  );
}
