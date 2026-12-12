import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEY = 'nithi.pin';

/** The app-lock PIN lives in the phone's secure storage (the browser's storage on web), never in the saved app data or backups. */
export async function getPin(): Promise<string | null> {
  try { return Platform.OS === 'web' ? (globalThis.localStorage?.getItem(KEY) ?? null) : await SecureStore.getItemAsync(KEY); } catch { return null; }
}
export async function setPin(pin: string): Promise<void> {
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, pin); else await SecureStore.setItemAsync(KEY, pin);
}
export async function clearPin(): Promise<void> {
  try { if (Platform.OS === 'web') globalThis.localStorage?.removeItem(KEY); else await SecureStore.deleteItemAsync(KEY); } catch { /* nothing to remove */ }
}
