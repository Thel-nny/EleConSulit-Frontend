import { api } from "./api";

/**
 * A landlord's properties, rooms and submeters (backend: app/routers/properties.py).
 * The landlord is never sent: the backend always uses the signed-in user, and answers
 * 404 for another landlord's property.
 */

// ---- Shapes (match app/schemas/properties.py; decimals arrive as strings) ----------------

export type PropertySummary = {
  id: string;
  name: string;
  address: string;
  room_count: number;
  utility_provider: string;
  cutoff_day: number | null;
};

export type MeterType = "DIGITAL_WHEEL" | "STATIC_DISPLAY";

export type Submeter = {
  id: string;
  serial_number: string | null;
  meter_type: MeterType;
  num_digits: number;
  decimal_places: number;
  max_load_kw: string;
  initial_reading_kwh: string;
  initial_reading_date: string; // "YYYY-MM-DD"
  /** Once true, digits and the starting reading can't change (bills depend on them). */
  has_readings: boolean;
};

export type Room = { id: string; property_id: string; name: string; submeter: Submeter | null };

export type PropertyDetail = {
  id: string;
  name: string;
  address: string;
  contact_number: string | null;
  utility_provider: string;
  cutoff_day: number | null;
  rooms: Room[];
};

export type PropertyInput = {
  name: string;
  address: string;
  contact_number: string | null;
  utility_provider: string;
  cutoff_day: number;
};

export type SubmeterInput = Omit<Submeter, "id" | "has_readings">;

// ---- Query keys: one place, so saving something refreshes every screen showing it ------

export const keys = {
  properties: ["landlord", "properties"] as const,
  property: (id: string) => ["landlord", "property", id] as const,
  providers: ["utility-providers"] as const,
};

// ---- Calls -------------------------------------------------------------------------------

const path = (id: string) => `/v1/properties/${encodeURIComponent(id)}`;

export const getProperties = () => api<PropertySummary[]>("/v1/properties");
export const getProperty = (id: string) => api<PropertyDetail>(path(id));
export const getProviders = () => api<string[]>("/v1/utility-providers");

export const registerProperty = (body: PropertyInput) =>
  api<PropertyDetail>("/v1/properties", { method: "POST", body: JSON.stringify(body) });

export const editProperty = (id: string, body: Partial<PropertyInput>) =>
  api<PropertyDetail>(path(id), { method: "PATCH", body: JSON.stringify(body) });

export const addRoom = (propertyId: string, body: { name: string; submeter: SubmeterInput | null }) =>
  api<Room>(`${path(propertyId)}/rooms`, { method: "POST", body: JSON.stringify(body) });

export const renameRoom = (propertyId: string, roomId: string, name: string) =>
  api<Room>(`${path(propertyId)}/rooms/${encodeURIComponent(roomId)}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });

export const saveSubmeter = (propertyId: string, roomId: string, body: SubmeterInput) =>
  api<Room>(`${path(propertyId)}/rooms/${encodeURIComponent(roomId)}/submeter`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

// ---- Form checks (the backend checks everything again) ----------------------------------

export type PropertyForm = {
  name: string;
  address: string;
  contact: string;
  provider: string;
  cutoffDay: string;
};

export type PropertyErrors = Partial<Record<keyof PropertyForm, string>>;

export function checkProperty(form: PropertyForm): PropertyErrors {
  const errors: PropertyErrors = {};
  if (!form.name.trim()) errors.name = "Enter the property's name.";
  if (!form.address.trim()) errors.address = "Enter the address.";
  if (form.contact.trim() && !/^[0-9+()\- ]{1,20}$/.test(form.contact.trim())) {
    errors.contact = "Use digits only, like 0917 123 4567.";
  }
  if (!form.provider.trim()) errors.provider = "Enter the electricity provider.";
  const day = Number(form.cutoffDay);
  if (!Number.isInteger(day) || day < 1 || day > 31) errors.cutoffDay = "Enter a day from 1 to 31.";
  return errors;
}

export function toPropertyInput(form: PropertyForm): PropertyInput {
  return {
    name: form.name.trim(),
    address: form.address.trim(),
    contact_number: form.contact.trim() || null,
    utility_provider: form.provider.trim(),
    cutoff_day: Number(form.cutoffDay),
  };
}

/** "Bills are cut on the 15th of every month." */
export function describeCutoff(day: number): string {
  if (day >= 29) return `Bills are cut on day ${day}, or the last day of shorter months.`;
  return `Bills are cut on day ${day} of every month.`;
}

export type SubmeterForm = {
  serial: string;
  meterType: MeterType;
  digits: string;
  decimals: string;
  maxLoad: string;
  initialReading: string;
  initialDate: string;
};

export type SubmeterErrors = Partial<Record<keyof SubmeterForm, string>>;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function checkSubmeter(form: SubmeterForm, today: string): SubmeterErrors {
  const errors: SubmeterErrors = {};
  const digits = Number(form.digits);
  const decimals = Number(form.decimals);
  if (!Number.isInteger(digits) || digits < 1 || digits > 9) errors.digits = "Count the digits on the meter (1–9).";
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 3) errors.decimals = "Use 0 to 3.";
  else if (!errors.digits && decimals >= digits) errors.decimals = "Must be fewer than the number of digits.";

  const load = Number(form.maxLoad);
  if (!form.maxLoad.trim() || !Number.isFinite(load) || load <= 0 || load >= 10000) {
    errors.maxLoad = "Enter the maximum load in kW, like 3.5.";
  }

  const reading = form.initialReading.trim();
  if (!/^\d+(\.\d+)?$/.test(reading)) {
    errors.initialReading = "Enter the number shown on the meter.";
  } else if (!errors.digits && !errors.decimals) {
    const [whole, fraction = ""] = reading.split(".");
    if (whole.replace(/^0+(?=\d)/, "").length > digits - decimals) {
      errors.initialReading = `Too long for a ${digits}-digit meter.`;
    } else if (fraction.replace(/0+$/, "").length > decimals) {
      errors.initialReading = decimals ? `The meter shows ${decimals} decimal place(s).` : "This meter shows whole numbers only.";
    }
  }

  if (!DAY.test(form.initialDate) || Number.isNaN(Date.parse(form.initialDate))) {
    errors.initialDate = "Pick the date from the calendar.";
  } else if (form.initialDate > today) {
    errors.initialDate = "The date can't be in the future.";
  }
  return errors;
}

export function toSubmeterInput(form: SubmeterForm): SubmeterInput {
  return {
    serial_number: form.serial.trim() || null,
    meter_type: form.meterType,
    num_digits: Number(form.digits),
    decimal_places: Number(form.decimals),
    max_load_kw: Number(form.maxLoad).toFixed(2),
    initial_reading_kwh: form.initialReading.trim(),
    initial_reading_date: form.initialDate,
  };
}

export function submeterForm(submeter: Submeter | null, today: string): SubmeterForm {
  if (!submeter) {
    return { serial: "", meterType: "DIGITAL_WHEEL", digits: "5", decimals: "0", maxLoad: "", initialReading: "", initialDate: today };
  }
  return {
    serial: submeter.serial_number ?? "",
    meterType: submeter.meter_type,
    digits: String(submeter.num_digits),
    decimals: String(submeter.decimal_places),
    maxLoad: String(Number(submeter.max_load_kw)),
    // "1234.500" -> "1234.5": show it the way the meter does.
    initialReading: Number(submeter.initial_reading_kwh).toFixed(submeter.decimal_places),
    initialDate: submeter.initial_reading_date,
  };
}

export const METER_TYPES: { value: MeterType; label: string }[] = [
  { value: "DIGITAL_WHEEL", label: "Rolling digits" },
  { value: "STATIC_DISPLAY", label: "Digital display" },
];
