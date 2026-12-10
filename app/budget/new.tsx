import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { TODAY } from '../../src/domain/clock';
import { monthOf } from '../../src/domain/dates';
import { goBack } from '../../src/lib/nav';
import { BudgetForm } from '../../src/ui/BudgetForm';

export default function NewBudget() {
  const router = useRouter(), setBudget = useStore(s => s.setBudget), { month = monthOf(TODAY) } = useLocalSearchParams<{ month?: string }>();
  return <BudgetForm month={month} onSave={(c, n) => { setBudget(month, c, n); goBack(router); }} />;
}
