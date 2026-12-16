import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { TODAY } from '../../src/domain/clock';
import { nowHHmm } from '../../src/domain/dates';
import { goBack } from '../../src/lib/nav';
import { TransactionForm } from '../../src/ui/TransactionForm';

/** Create a repeat without adding a transaction now: the first date shows up as due (or is added on its own, if set to automatic). */
export default function NewRepeat() {
  const router = useRouter(), q = useLocalSearchParams<{ title?: string; type?: string }>(), { accounts, settings } = useStore();
  const active = accounts.filter(a => !a.archived);
  const defaultAccount = (active.find(a => a.id === settings.defaultAccountId) ?? active[0])?.id ?? '';
  return (
    <TransactionForm mode="new" repeatOnly initial={{ type: q.type === 'income' ? 'income' : 'expense', loan: '', person: '', amount: '', categoryId: '', accountId: defaultAccount, toAccountId: '', date: TODAY, time: nowHHmm(), title: q.title ?? '', note: '' }}
      onSubmit={() => goBack(router)} />
  );
}
