import { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { getPin } from '../lib/pin';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { PinPad } from './PinPad';

/** The PIN is asked on a fresh start, and again when the app is opened after being away this long. */
const LOCK_AFTER_MIN = 15;

/** Five wrong PINs in a row and the pad waits half a minute. */
export function usePinCheck() {
  const [error, setError] = useState(''), [wait, setWait] = useState(0), misses = useRef(0);
  useEffect(() => { if (wait <= 0) return; const id = setTimeout(() => { setWait(w => w - 1); }, 1000); return () => clearTimeout(id); }, [wait]);
  const check = async (typed: string): Promise<boolean> => {
    const ok = typed === (await getPin());
    if (ok) { misses.current = 0; setError(''); return true; }
    misses.current += 1;
    if (misses.current >= 5) { misses.current = 0; setWait(30); setError('Too many tries'); } else setError('Wrong PIN');
    return false;
  };
  return { error: wait > 0 ? `Too many tries. Wait ${wait}s` : error, locked: wait > 0, check, clear: () => setError('') };
}

/** Covers the app until the PIN is typed. Only active when the person turned App lock on in Settings. */
export function AppLock() {
  const t = useTheme(), on = useStore(s => !!s.settings.appLock);
  const [locked, setLocked] = useState(on), [pin, setPin] = useState(''), away = useRef<number | null>(null), c = usePinCheck();
  useEffect(() => { if (on) getPin().then(p => { if (p === null) { useStore.getState().setAppLock(false); setLocked(false); } }); }, [on]); // a lost PIN must never lock the person out
  useEffect(() => {
    if (!on) return;
    const sub = AppState.addEventListener('change', s => {
      if (s === 'background') away.current = Date.now();
      else if (s === 'active' && away.current !== null) { if (Date.now() - away.current >= LOCK_AFTER_MIN * 60000) setLocked(true); away.current = null; }
    });
    return () => sub.remove();
  }, [on]);
  const type = (v: string) => {
    setPin(v); c.clear();
    if (v.length === 4) c.check(v).then(ok => { if (ok) setLocked(false); setPin(''); });
  };
  if (!on || !locked) return null;
  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 28, zIndex: 100 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="lock" size={24} color={t.accent} /></View>
        <Txt v="title" style={{ fontSize: 24, letterSpacing: -0.6 }}>Enter PIN</Txt>
      </View>
      <PinPad value={pin} onChange={type} error={c.error} disabled={c.locked} />
    </View>
  );
}
