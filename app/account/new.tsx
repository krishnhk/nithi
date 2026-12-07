import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { accountStyle } from '../../src/domain/accounts';
import { AccountForm } from '../../src/ui/AccountForm';

export default function NewAccount() {
  const router = useRouter(); const { addAccount, setDefaultAccount } = useStore();
  return (
    <AccountForm mode="new" initial={{ name: '', type: 'Savings account', opening: '', makeDefault: false }} onSubmit={v => {
      const id = addAccount({ name: v.name.trim(), type: v.type, institution: '', ...accountStyle(v.type), opening: Number(v.opening) });
      if (v.makeDefault) setDefaultAccount(id);
      router.replace({ pathname: '/account/added', params: { id } });
    }} />
  );
}
