import { goBack } from '../../src/lib/nav';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { accountStyle, ACC_TYPES } from '../../src/domain/accounts';
import { AccountForm } from '../../src/ui/AccountForm';
import { FormScreen } from '../../src/ui/FormScreen';
import { Txt } from '../../src/ui/Txt';

export default function EditAccount() {
  const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, settings, updateAccount, setDefaultAccount } = useStore(); const a = accounts.find(x => x.id === id);
  if (!a) return <FormScreen title="Edit account"><Txt v="caption" color="muted">This account could not be found.</Txt></FormScreen>;
  const type = (ACC_TYPES as readonly string[]).includes(a.type) ? (a.type as (typeof ACC_TYPES)[number]) : 'Other';
  const isDefault = settings.defaultAccountId === a.id;
  return (
    <AccountForm mode="edit" alreadyDefault={isDefault} initial={{ name: a.name, type, opening: String(a.opening), makeDefault: isDefault }} onSubmit={v => {
      updateAccount(a.id, { name: v.name.trim(), type: v.type, ...accountStyle(v.type), opening: Number(v.opening) });
      if (v.makeDefault && !isDefault) setDefaultAccount(a.id);
      goBack(router);
    }} />
  );
}
