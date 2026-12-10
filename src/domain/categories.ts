import type { Category, Txn } from './types';

export const CAT_ICONS = ['coffee', 'shopping-bag', 'truck', 'zap', 'film', 'home', 'heart', 'book', 'gift', 'smartphone', 'briefcase', 'shopping-cart', 'send', 'target', 'tag', 'credit-card'] as const;
export const CAT_COLORS = ['#E3920F', '#3B82E8', '#8B5CF6', '#DB4F83', '#0FA597', '#E5533D', '#5FA320', '#64748B'] as const;

/** The earlier default colours, in the same order as CAT_COLORS. Saved categories still wearing one are moved to the new colour; a colour someone picked themselves is left alone. */
const OLD_CAT_COLORS = ['#D08A2E', '#2B6CB0', '#9B5DB0', '#8A7A2E', '#2A9D8F', '#C2503A', '#1B7F47', '#5B6770'], OLD_EXTRA: Record<string, string> = { '#5C8F3A': '#0FA597' };
export const refreshCategoryColors = (cats: Category[]): Category[] => cats.map(c => { const i = OLD_CAT_COLORS.indexOf(c.color), n = i >= 0 ? CAT_COLORS[i] : OLD_EXTRA[c.color]; return n ? { ...c, color: n } : c; });

/** What depends on a category: used to decide whether it can be removed safely. */
export function categoryUsage(id: string, cats: Category[], txns: Txn[]) {
  const children = cats.filter(c => c.parentId === id).length;
  const used = txns.filter(t => t.categoryId === id).length;
  return { children, used, blocked: children > 0 || used > 0 };
}
export function blockedReason(name: string, u: ReturnType<typeof categoryUsage>) {
  const parts: string[] = [];
  if (u.children) parts.push(`${u.children} subcategor${u.children === 1 ? 'y' : 'ies'}`);
  if (u.used) parts.push(`${u.used} transaction${u.used === 1 ? '' : 's'}`);
  return `${name} can't be removed because it has ${parts.join(', ')}. Edit it instead, or remove those first.`;
}

/** Subcategories have no icon of their own: they display their parent's icon and colour. */
export const rootOf = (cats: Category[], c: Category) => (c.parentId ? cats.find(x => x.id === c.parentId) ?? c : c);

/** Icon and colour to store: a subcategory takes its parent's, a top-level category keeps its own. */
export function inherit(parentId: string, cats: Category[], icon: string, color: string) {
  const p = cats.find(c => c.id === parentId);
  return { icon: p?.icon ?? icon, color: p?.color ?? color };
}
