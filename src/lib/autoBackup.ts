import { AppState, Platform } from 'react-native';
import { useEffect } from 'react';
import { Directory } from 'expo-file-system';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { useStore } from '../store/useStore';
import { toBackup } from './dataIO';

/** One file in the folder the user chose, replaced each time so it never piles up. */
const NAME = 'nithi-backup.json';
const TASK = 'nithi-nightly-backup';
const AT_HOUR = 2; // the nightly copy is due from 2 AM

/** The most recent 2 AM that has already passed. A backup older than this is due. */
const lastSlot = (now = new Date()) => { const d = new Date(now); d.setHours(AT_HOUR, 0, 0, 0); if (d > now) d.setDate(d.getDate() - 1); return d; };
export const backupDue = () => { const { backupFolder, backupAt } = useStore.getState().settings; return !!backupFolder && (!backupAt || new Date(backupAt) < lastSlot()); };

/** Automatic backup writes into an Android folder the user picked once, so it only exists there. */
export const autoBackupSupported = Platform.OS === 'android';

/** Opens the system folder picker. Resolves to the folder's uri, or null if they cancel. */
export async function pickBackupFolder(): Promise<string | null> {
  try { return (await Directory.pickDirectoryAsync()).uri; } catch { return null; }
}

/** Writes the current data into the chosen folder. Throws if the folder is gone or not writable. */
export function writeBackupNow(): string {
  const s = useStore.getState(); const folder = s.settings.backupFolder;
  if (!folder) throw new Error('Choose a backup folder first.');
  const text = toBackup({ accounts: s.accounts, categories: s.categories, txns: s.txns, goals: s.goals, settings: s.settings, people: s.people, ledger: s.ledger, budgets: s.budgets, repeats: s.repeats });
  try {
    const dir = new Directory(folder);
    const old = dir.list().find(e => e.name === NAME && 'write' in e);
    const f = old && 'write' in old ? old : dir.createFile(NAME, 'application/json');
    f.write(text);
  } catch { throw new Error('nithi cannot reach the backup folder. Choose it again.'); }
  const at = new Date().toISOString();
  s.setBackup(folder, at);
  return at;
}

// Android runs this about once an hour at the system's choosing, so the copy lands shortly after 2 AM, not at exactly 2:00.
if (autoBackupSupported) {
  TaskManager.defineTask(TASK, async () => {
    try {
      if (!useStore.persist.hasHydrated()) await useStore.persist.rehydrate();
      if (backupDue()) writeBackupNow();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch { return BackgroundTask.BackgroundTaskResult.Failed; }
  });
}

/** Schedules the nightly copy while a folder is chosen, and catches up when the app is opened or left after a missed night. */
export function useAutoBackup() {
  const folder = useStore(s => s.settings.backupFolder);
  useEffect(() => {
    if (!autoBackupSupported) return;
    if (folder) BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 }).catch(() => {});
    else BackgroundTask.unregisterTaskAsync(TASK).catch(() => {});
  }, [folder]);
  useEffect(() => {
    if (!autoBackupSupported) return;
    const run = () => { if (backupDue()) { try { writeBackupNow(); } catch { /* shown as "Last" going stale in Settings */ } } };
    run();
    const sub = AppState.addEventListener('change', st => { if (st !== 'active') run(); });
    return () => sub.remove();
  }, [folder]);
}
