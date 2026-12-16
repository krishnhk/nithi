import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { Account, Category, Goal, LedgerEntry, Person, Repeat, Settings, Txn, Budget } from '../domain/types';

export interface Snapshot { accounts: Account[]; categories: Category[]; txns: Txn[]; goals: Goal[]; settings: Settings; people?: Person[]; ledger?: LedgerEntry[]; budgets?: Budget[]; repeats?: Repeat[] }

const csvCell = (v: string | number) => { const s = String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** One row per transaction, with names instead of ids so the sheet reads on its own. */
export function toCsv({ txns, accounts, categories }: Pick<Snapshot, 'txns' | 'accounts' | 'categories'>) {
  const acc = (id: string | null) => accounts.find(a => a.id === id)?.name ?? '', cat = (id: string | null) => categories.find(c => c.id === id)?.name ?? '';
  const rows = [...txns].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(t =>
    [t.date, t.time, t.type, t.amount, t.title, cat(t.categoryId), acc(t.accountId), acc(t.toAccountId), t.note, (t.tags ?? []).join(' ')].map(csvCell).join(','));
  return ['Date,Time,Type,Amount,Title,Category,Account,To account,Note,Tags', ...rows].join('\n');
}

export const toBackup = (s: Snapshot) => JSON.stringify({ app: 'nithi', version: 1, exportedAt: new Date().toISOString(), ...s }, null, 2);

/** Returns the snapshot, or throws an Error with a user-readable message. */
export function parseBackup(text: string): Snapshot {
  let d: any;
  try { d = JSON.parse(text); } catch { throw new Error('This file is not a valid nithi backup.'); }
  if (d?.app !== 'nithi' || !Array.isArray(d.accounts) || !Array.isArray(d.categories) || !Array.isArray(d.txns)) throw new Error('This file is not a nithi backup.');
  return { accounts: d.accounts, categories: d.categories, txns: d.txns, goals: Array.isArray(d.goals) ? d.goals : [], settings: d.settings, people: Array.isArray(d.people) ? d.people : [], budgets: Array.isArray(d.budgets) ? d.budgets : [], ledger: Array.isArray(d.ledger) ? d.ledger : [], repeats: Array.isArray(d.repeats) ? d.repeats : [] };
}

/** Writes a text file and opens the system share sheet (a plain download on web). */
export async function shareText(name: string, text: string, mimeType: string) {
  if (Platform.OS === 'web') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mimeType })); a.download = name; a.click(); URL.revokeObjectURL(a.href); return;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create(); f.write(text);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}

/** Lets the user pick a backup file. Resolves to null if they cancel. */
export async function pickBackup(): Promise<Snapshot | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled) return null;
  const a = r.assets[0];
  const text = Platform.OS === 'web' && a.file ? await a.file.text() : await new File(a.uri).text();
  return parseBackup(text);
}

export const stamp = () => new Date().toISOString().slice(0, 10);
