import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useStore } from '../store/useStore';
import { todayNow } from '../domain/clock';
import { toast } from '../ui/Toast';

/** Adds repeating transactions that came due while the app was closed: once the saved data is loaded, and again each time the app comes back to the front. */
export function useRepeatRunner(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const run = () => { const n = useStore.getState().runRepeats(todayNow()); if (n > 0) toast(n === 1 ? 'Added 1 repeating transaction' : `Added ${n} repeating transactions`); };
    run();
    const sub = AppState.addEventListener('change', st => { if (st === 'active') run(); });
    return () => sub.remove();
  }, [ready]);
}
