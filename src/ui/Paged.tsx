import { useState, type ReactNode } from 'react';
import { Pressable } from 'react-native';
import { Txt } from './Txt';

/** Draws a long list a page at a time with a "Show more" row, so thousands of transactions don't all render at once.
 *  Starts over from the first page when `resetKey` changes (e.g. a new search word). */
export function Paged<T>({ items, resetKey, page = 20, children }: { items: T[]; resetKey?: string; page?: number; children: (shown: T[], offset: number) => ReactNode }) {
  const [shown, setShown] = useState(page); const [key, setKey] = useState(resetKey);
  if (key !== resetKey) { setKey(resetKey); setShown(page); }
  const rest = items.length - shown;
  return (
    <>
      {children(items.slice(0, shown), 0)}
      {rest > 0 && (
        <Pressable onPress={() => setShown(n => n + page)} accessibilityRole="button" accessibilityLabel="Show more" style={({ pressed }) => ({ alignItems: 'center', paddingVertical: 16, opacity: pressed ? 0.6 : 1 })}>
          <Txt v="semi" color="accent" style={{ fontSize: 14 }}>Show more days</Txt>
        </Pressable>
      )}
    </>
  );
}
