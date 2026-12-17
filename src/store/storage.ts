import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import type { StateStorage } from 'zustand/middleware';

/** Saves the app's data in the app's private storage on the phone (localStorage in a browser).
 *  Two complete copies are kept: every save writes the spare first and the main file second, so a crash or a
 *  power cut in the middle of a write can only ruin one of them, and loading falls back to the other. */
const main = () => new File(Paths.document, 'nithi-data.json');
const spare = () => new File(Paths.document, 'nithi-data.bak.json');

const valid = (s: string | null): s is string => { if (!s) return false; try { JSON.parse(s); return true; } catch { return false; } };
const read = async (f: File) => { try { return f.exists ? await f.text() : null; } catch { return null; } };
const put = (f: File, value: string) => { if (!f.exists) f.create(); f.write(value); };

export const deviceStorage: StateStorage = {
  getItem: async name => {
    if (Platform.OS === 'web') return typeof localStorage === 'undefined' ? null : localStorage.getItem(name);
    const a = await read(main());
    if (valid(a)) return a;
    const b = await read(spare());
    return valid(b) ? b : a; // both unreadable: hand back what there is so the failure shows up, never silently start empty
  },
  setItem: async (name, value) => {
    if (Platform.OS === 'web') { if (typeof localStorage !== 'undefined') localStorage.setItem(name, value); return; }
    try { put(spare(), value); } catch { /* the main file is still written below */ }
    put(main(), value);
  },
  removeItem: async name => {
    if (Platform.OS === 'web') { if (typeof localStorage !== 'undefined') localStorage.removeItem(name); return; }
    for (const f of [main(), spare()]) if (f.exists) f.delete();
  },
};
