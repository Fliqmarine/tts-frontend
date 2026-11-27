import type { Currency } from "./types/currency.types";

export const CURRENCY_STORAGE_KEY = "tts.currency-master";
const CURRENCY_CHANGE_EVENT = "tts:currency-master-updated";

export const DEFAULT_CURRENCIES: Currency[] = [
  { id: 1, code: "USD", country: "United States", currency: "US Dollar", symbol: "$", active: true, conversion_rate: 1 },
  { id: 2, code: "INR", country: "India", currency: "Indian Rupee", symbol: "₹", active: true, conversion_rate: 83.5 },
  { id: 3, code: "EUR", country: "Eurozone", currency: "Euro", symbol: "€", active: true, conversion_rate: 0.92 },
  { id: 4, code: "GBP", country: "United Kingdom", currency: "British Pound", symbol: "£", active: false, conversion_rate: 0.79 },
  { id: 5, code: "AED", country: "United Arab Emirates", currency: "UAE Dirham", symbol: "د.إ", active: true, conversion_rate: 3.67 },
];

export function readCurrencyMaster(): Currency[] {
  try {
    const stored = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (!stored) return DEFAULT_CURRENCIES;
    const parsed: unknown = JSON.parse(stored);
    if (Array.isArray(parsed)) return parsed as Currency[];
  } catch {
    // Fall back to the initial currency master if browser storage is unavailable or invalid.
  }
  return DEFAULT_CURRENCIES;
}

export function saveCurrencyMaster(currencies: Currency[]) {
  localStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(currencies));
  window.dispatchEvent(new Event(CURRENCY_CHANGE_EVENT));
}

export function updateCurrencyMaster(updater: (currencies: Currency[]) => Currency[]) {
  saveCurrencyMaster(updater(readCurrencyMaster()));
}

export function subscribeToCurrencyMaster(onChange: (currencies: Currency[]) => void) {
  const refresh = () => onChange(readCurrencyMaster());
  window.addEventListener(CURRENCY_CHANGE_EVENT, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(CURRENCY_CHANGE_EVENT, refresh);
    window.removeEventListener("storage", refresh);
  };
}
