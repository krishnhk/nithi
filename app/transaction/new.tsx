import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { TODAY } from '../../src/domain/clock';
import { nowHHmm } from '../../src/domain/dates';
import type { TxnType } from '../../src/domain/types';
import { goBack } from '../../src/lib/nav';
import { TransactionForm } from '../../src/ui/TransactionForm';

export default function NewTransaction() {
  const router = useRouter(); const p = useLocalSearchParams<{ type?: TxnType; account?: string }>();
  const { accounts, settings, addTxn } = useStore();
  const active = accounts.filter(a => !a.archived);
  const defaultAccount = p.account ?? (active.find(a => a.id === settings.defaultAccountId) ?? active[0])?.id ?? '';
  return (
    <TransactionForm mode="new" initial={{ type: p.type ?? 'expense', amount: '', categoryId: '', accountId: defaultAccount, toAccountId: '', date: TODAY, time: nowHHmm(), title: '', note: '' }}
      onSubmit={t => { addTxn(t); goBack(router); }} />
  );
}
