import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import type { StateStorage } from 'zustand/middleware';

/** Saves the app's data as one JSON file in the app's private storage on the phone (localStorage in a browser). */
const file = () => new File(Paths.document, 'nithi-data.json');

export const deviceStorage: StateStorage = {
  getItem: async name => {
    if (Platform.OS === 'web') return typeof localStorage === 'undefined' ? null : localStorage.getItem(name);
    const f = file();
    return f.exists ? await f.text() : null;
  },
  setItem: async (name, value) => {
    if (Platform.OS === 'web') { if (typeof localStorage !== 'undefined') localStorage.setItem(name, value); return; }
    const f = file();
    if (!f.exists) f.create();
    f.write(value);
  },
  removeItem: async name => {
    if (Platform.OS === 'web') { if (typeof localStorage !== 'undefined') localStorage.removeItem(name); return; }
    const f = file();
    if (f.exists) f.delete();
  },
};
