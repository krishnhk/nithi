import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { allTags, normTag } from '../src/domain/tags';
import { TODAY } from '../src/domain/clock';
import { monthOf } from '../src/domain/dates';
import { myShare } from '../src/domain/calc';
import { Amt } from '../src/ui/Amt';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { Icon } from '../src/ui/Icon';
import { Card } from '../src/ui/Card';
import { Popup } from '../src/ui/Popup';
import { Button } from '../src/ui/Button';
import { noOutline } from '../src/ui/TextField';

/** Rename, merge or remove tags. Tags themselves are created inline on a transaction. */
export default function Tags() {
  const t = useTheme(); const router = useRouter(); const { txns, renameTag } = useStore();
  const used = useMemo(() => allTags(txns), [txns]); // most used first
  const last = useMemo(() => { const m: Record<string, string> = {}; txns.forEach(x => (x.tags ?? []).forEach(g => { const k = x.date + x.time; if (!m[g] || k > m[g]) m[g] = k; })); return m; }, [txns]);
  // All-time money per tag, loans left out like Insights: spent, or received when a tag was only ever used on income.
  const money = useMemo(() => { const m: Record<string, { exp: number; inc: number }> = {}; txns.forEach(x => { if (x.loanWith || x.type === 'transfer') return; (x.tags ?? []).forEach(g => { const e = m[g] ?? (m[g] = { exp: 0, inc: 0 }); if (x.type === 'expense') e.exp += myShare(x); else e.inc += myShare(x); }); }); return m; }, [txns]);
  const count = (g: string) => txns.filter(x => x.tags?.includes(g)).length;
  const [edit, setEdit] = useState<string | null>(null), [del, setDel] = useState<string | null>(null), [name, setName] = useState(''), [q, setQ] = useState(''), [sort, setSort] = useState<'used' | 'az' | 'recent'>('used');
  const tags = useMemo(() => {
    const needle = normTag(q), l = used.filter(g => !needle || g.includes(needle));
    return sort === 'az' ? [...l].sort((a, b) => a.localeCompare(b)) : sort === 'recent' ? [...l].sort((a, b) => (last[b] ?? '').localeCompare(last[a] ?? '')) : l;
  }, [used, q, sort, last]);
  const next = normTag(name), merging = !!edit && next !== edit && used.includes(next);
  const close = () => { setEdit(null); setDel(null); setName(''); };

  return (
    <Screen rule ruleGap={14} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Tags</Txt>}>
      {used.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, backgroundColor: t.surface2, paddingHorizontal: 12 }}>
            <Icon name="search" size={16} color={t.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search tags" placeholderTextColor={t.muted} accessibilityLabel="Search tags" autoCapitalize="none" autoCorrect={false}
              style={[{ flex: 1, fontFamily: t.font.medium, fontSize: 15, color: t.text }, noOutline]} />
            {q ? <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search"><Icon name="x" size={16} color={t.muted} /></Pressable> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([['used', 'Most used'], ['az', 'A–Z'], ['recent', 'Recent']] as const).map(([k, label]) => (
              <Pressable key={k} onPress={() => setSort(k)} accessibilityRole="button" accessibilityState={{ selected: sort === k }} accessibilityLabel={`Sort by ${label}`}
                style={{ paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: sort === k ? t.accent : t.line, backgroundColor: t.surface }}>
                <Txt v="semi" color={sort === k ? 'text' : 'muted'} style={{ fontSize: 12.5 }}>{label}</Txt>
              </Pressable>
            ))}
          </View>
          {tags.length ? (
            <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
              {tags.map((g, i) => (
                <View key={g} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                  <Pressable onPress={() => router.push({ pathname: '/tag/[name]', params: { name: g, kind: (money[g]?.exp ?? 0) > 0 || !(money[g]?.inc) ? 'expense' : 'income', range: 'month', anchor: monthOf(TODAY) } })} accessibilityRole="button" accessibilityLabel={`${g} transactions`} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="tag" size={16} color={t.muted} /></View>
                    <View style={{ flex: 1 }}>
                      <Txt v="h" numberOfLines={1}>{g}</Txt>
                      <Txt v="caption" color="muted">{count(g)} {count(g) === 1 ? 'transaction' : 'transactions'}</Txt>
                    </View>
                    {(money[g]?.exp ?? 0) > 0 ? <Amt value={money[g].exp} v="semi" style={{ fontSize: 14 }} /> : (money[g]?.inc ?? 0) > 0 ? <Amt value={money[g].inc} v="semi" color="income" style={{ fontSize: 14 }} /> : null}
                  </Pressable>
                  <Pressable onPress={() => { setEdit(g); setName(g); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Rename ${g}`} style={{ padding: 8 }}><Icon name="edit-2" size={18} color={t.muted} /></Pressable>
                  <Pressable onPress={() => setDel(g)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${g}`} style={{ padding: 8 }}><Icon name="trash-2" size={18} color={t.danger} /></Pressable>
                </View>
              ))}
            </Card>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14, textAlign: 'center' }}>No tags match “{q.trim()}”.</Txt>}
        </>
      ) : (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 60, paddingHorizontal: 20 }}>
          <Icon name="tag" size={28} color={t.muted} />
          <Txt v="h">No tags yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Add tags while recording a transaction. They will show up here.</Txt>
        </View>
      )}

      <Popup visible={!!edit} onClose={close} title="Rename tag">
        <TextInput value={name} onChangeText={setName} autoFocus maxLength={24} accessibilityLabel="Tag name" placeholder="Tag name" placeholderTextColor={t.muted}
          style={[{ height: 48, borderRadius: 14, backgroundColor: t.surface2, paddingHorizontal: 14, color: t.text, fontFamily: t.font.body, fontSize: 16 }, noOutline]} />
        {merging ? <Txt v="caption" color="muted" style={{ paddingTop: 8 }}>“{next}” already exists. They will be merged.</Txt> : null}
        <View style={{ paddingTop: 14, paddingBottom: 8 }}>
          <Button label={merging ? 'Merge' : 'Save'} disabled={!next || next === edit} onPress={() => { if (edit) renameTag(edit, next); close(); }} />
        </View>
      </Popup>
      <Popup visible={!!del} onClose={close} title={`Remove “${del ?? ''}”?`}>
        <Txt v="body" color="muted" style={{ paddingBottom: 14 }}>It is taken off {del ? count(del) : 0} transactions. The transactions themselves stay.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Remove" variant="danger" onPress={() => { if (del) renameTag(del, ''); close(); }} />
          <Button label="Cancel" variant="secondary" onPress={close} />
        </View>
      </Popup>
    </Screen>
  );
}
