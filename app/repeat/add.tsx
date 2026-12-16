import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { todayNow } from '../../src/domain/clock';
import { describe, dueOccurrences } from '../../src/domain/repeat';
import { goBack } from '../../src/lib/nav';
import { toast } from '../../src/ui/Toast';
import { TransactionForm } from '../../src/ui/TransactionForm';
import { FormScreen } from '../../src/ui/FormScreen';
import { Txt } from '../../src/ui/Txt';

/** Add the next due payment of a repeat: the New transaction form, filled in from the repeat. Saving adds it and counts it as done. */
export default function AddFromRepeat() {
  const router = useRouter(), { id } = useLocalSearchParams<{ id: string }>(), today = todayNow();
  const { repeats, takeDue } = useStore(), r = repeats.find(x => x.id === id), due = r ? dueOccurrences(r, today)[0] : undefined;
  if (!r || !due) return <FormScreen title="Add payment"><Txt v="caption" color="muted">This repeat has nothing due right now.</Txt></FormScreen>;
  return (
    <TransactionForm mode="new" fromRepeat={{ name: r.title, rule: describe(r) }}
      initial={{ type: r.type, loan: '', person: '', amount: String(r.amount), categoryId: r.categoryId ?? '', accountId: r.accountId, toAccountId: r.toAccountId ?? '', date: due.date, time: r.time, title: '', note: r.note, tags: r.tags ?? [] }}
      onSubmit={t => {
        takeDue(r.id, today, 'add', { type: t.type, amount: t.amount, date: t.date, time: t.time, title: t.title.trim() || r.title, note: t.note, categoryId: t.categoryId, accountId: t.accountId, toAccountId: t.toAccountId, tags: t.tags ?? [] });
        toast(`Added ${t.title || r.title}`); goBack(router);
      }} />
  );
}
