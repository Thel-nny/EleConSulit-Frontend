import { useQuery } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { validLandlordRate } from "./landlordBilling";

// A local default for preparing bills. The provider rate stays server-managed.
export const cycleRateKey = (id: string) => ["landlord", "cycle-rate", id] as const;
const storageKey = (id: string) => `eleconsulit.landlord-rate.${id}`;

export function useCycleRate(id: string) {
  return useQuery({
    queryKey: cycleRateKey(id),
    queryFn: async () => {
      const key = storageKey(id);
      const value = Platform.OS === "web" ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
      return value && validLandlordRate(value) ? value : null;
    },
    retry: false,
  });
}

export async function saveCycleRate(id: string, value: string) {
  if (!validLandlordRate(value)) throw new Error("Enter a rate from 0.01 to 99.99.");
  const rate = Number(value).toFixed(2);
  if (Platform.OS === "web") localStorage.setItem(storageKey(id), rate);
  else await SecureStore.setItemAsync(storageKey(id), rate);
  return rate;
}
