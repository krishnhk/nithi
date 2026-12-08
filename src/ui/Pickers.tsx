import { Pressable, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { accountStyle } from '../domain/accounts';
import { balanceOf } from '../domain/calc';
import { Amt } from './Amt';
import { Popup } from './Popup';
import { Icon } from './Icon';
import { Txt } from './Txt';

function Row({ icon, color, label, sub, right, selected, disabled, indent, onPress }: { icon: string; color: string; label: string; sub?: string; right?: React.ReactNode; selected?: boolean; disabled?: boolean; indent?: boolean; onPress: () => void }) {
  const t = useTheme();
  const style = { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingLeft: indent ? 20 : 0, borderBottomWidth: 1, borderBottomColor: t.line, opacity: disabled ? 0.4 : 1 } as const;
  const content = (
    <>
      {indent
        ? <View style={{ width: 38, alignItems: "center" }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} /></View>
        : <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: color + "26", alignItems: "center", justifyContent: "center" }}><Icon name={icon as never} size={18} color={color} /></View>}
      <View style={{ flex: 1, gap: 1 }}><Txt v={indent ? "body" : "h"}>{label}</Txt>{sub ? <Txt v="caption" color="muted">{sub}</Txt> : null}</View>
      {right}{selected ? <Icon name="check" size={18} color={t.accent} /> : null}
    </>
  );
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected, disabled: !!disabled }} style={style}>{content}</Pressable>;
}

/** Categories of one kind, with subcategories indented under their parent. "Manage" opens the full category screen. */
export function CategorySheet({ visible, onClose, kind, selected, onSelect, onManage }: { visible: boolean; onClose: () => void; kind: "income" | "expense"; selected: string; onSelect: (id: string) => void; onManage: () => void }) {
  const t = useTheme(); const { categories } = useStore();
  const roots = categories.filter(c => c.kind === kind && !c.parentId);
  const pick = (id: string) => { onSelect(id); onClose(); };
  const row = (c: (typeof categories)[number], indent?: boolean) => <Row key={c.id} indent={indent} icon={c.icon} color={c.color} label={c.name} selected={selected === c.id} onPress={() => pick(c.id)} />;
  return (
    <Popup visible={visible} onClose={onClose} title="Category"
      action={<Pressable onPress={onManage} hitSlop={8} accessibilityRole="button" accessibilityLabel="Manage categories" style={{ height: 34, paddingHorizontal: 10, justifyContent: "center" }}><Txt style={{ fontFamily: t.font.semi, fontSize: 13.5, color: t.accent }}>Manage</Txt></Pressable>}>
      {roots.map(r => <View key={r.id}>{row(r)}{categories.filter(c => c.parentId === r.id).map(c => row(c, true))}</View>)}
    </Popup>
  );
}

/** Active accounts with live balances. `disabledId` greys out one account (e.g. the transfer source). */
export function AccountSheet({ visible, onClose, title, selected, disabledId, onSelect }: { visible: boolean; onClose: () => void; title: string; selected: string; disabledId?: string; onSelect: (id: string) => void }) {
  const { accounts, txns, ledger } = useStore();
  return (
    <Popup visible={visible} onClose={onClose} title={title}>
      {accounts.filter(a => !a.archived).map(a => {
        const st = accountStyle(a.type);
        return <Row key={a.id} icon={st.icon} color={st.color} label={a.name} sub={a.id === disabledId ? 'Same as source' : a.type} disabled={a.id === disabledId} selected={selected === a.id}
          right={<Amt value={balanceOf(a, txns, ledger)} v="label" color="muted" />} onPress={() => { onSelect(a.id); onClose(); }} />;
      })}
    </Popup>
  );
}
