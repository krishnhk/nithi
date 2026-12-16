import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { goBack } from '../../src/lib/nav';
import { FormScreen } from '../../src/ui/FormScreen';
import { TransactionForm } from '../../src/ui/TransactionForm';
import { Txt } from '../../src/ui/Txt';

export default function EditTransaction() {
  const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { txns, updateTxn, deleteTxn } = useStore(); const tx = txns.find(x => x.id === id);
  if (!tx) return <FormScreen title="Edit transaction"><Txt v="caption" color="muted">This transaction could not be found.</Txt></FormScreen>;
  return (
    <TransactionForm mode="edit" shared={{ id: tx.id, myShare: tx.myShare, paidBy: tx.paidBy, loanWith: tx.loanWith, settled: tx.settled, repeatId: tx.repeatId }} initial={{ type: tx.type, amount: String(tx.amount), categoryId: tx.categoryId ?? '', accountId: tx.accountId, toAccountId: tx.toAccountId ?? '', date: tx.date, time: tx.time || '12:00', title: tx.title, note: tx.note, fixed: !!tx.loanWith, tags: tx.tags ?? [] }}
      onSubmit={t => { updateTxn(tx.id, t); goBack(router); }}
      onDelete={() => { goBack(router); deleteTxn(tx.id); }} />
  );
}
