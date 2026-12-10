import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { goBack } from '../../src/lib/nav';
import { BudgetForm } from '../../src/ui/BudgetForm';
import { FormScreen } from '../../src/ui/FormScreen';
import { Txt } from '../../src/ui/Txt';

export default function EditBudget() {
  const router = useRouter(), { id } = useLocalSearchParams<{ id: string }>();
  const { budgets, setBudget, removeBudget } = useStore(), b = budgets.find(x => x.id === id);
  if (!b) return <FormScreen title="Edit budget"><Txt v="caption" color="muted">This budget could not be found.</Txt></FormScreen>;
  return <BudgetForm month={b.month} categoryId={b.categoryId} initialAmount={b.amount} onSave={(c, n) => { setBudget(b.month, c, n); goBack(router); }} onDelete={() => { removeBudget(b.id); goBack(router); }} />;
}
