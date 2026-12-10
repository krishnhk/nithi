import { useEffect, useState } from 'react';
import { usePathname } from 'expo-router';
import { TODAY } from '../domain/clock';
import { monthOf } from '../domain/dates';
import type { RangeKey } from '../domain/ranges';

const TAB_PATHS = ['/', '/transactions', '/insights', '/budgets', '/more'];

/** Period state that starts on the current month and resets when the user moves to a different tab.
 *  Pushing a detail screen (e.g. a category page) keeps it, so coming back lands where you left off. */
export function usePeriod(ownPath: string) {
  const [range, setRange] = useState<RangeKey>('month');
  const [anchor, setAnchor] = useState(monthOf(TODAY));
  const pathname = usePathname();
  useEffect(() => { if (pathname !== ownPath && TAB_PATHS.includes(pathname)) { setRange('month'); setAnchor(monthOf(TODAY)); } }, [pathname, ownPath]);
  return { range, setRange, anchor, setAnchor };
}
