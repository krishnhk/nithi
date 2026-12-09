import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { ToastHost } from '../src/ui/Toast';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { syncOweAlerts } from '../src/lib/oweAlerts';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '../src/theme/tokens';
import { AnimatedSplash } from '../src/ui/AnimatedSplash';
import { TODAY } from '../src/domain/clock';
import { useStore } from '../src/store/useStore';

/** Keeps "X owes you" notifications in step with the ledger, and opens the person's reminder when one is tapped. */
function OweAlerts() {
  const router = useRouter(), people = useStore(s => s.people), ledger = useStore(s => s.ledger);
  const netDues = useStore(s => s.netDues);
  useEffect(() => { syncOweAlerts(people, ledger).catch(() => {}); }, [people, ledger]);
  // Someone whose balance is zero keeps no open dues: close any that run against each other.
  useEffect(() => { people.forEach(p => netDues(p.id, TODAY)); }, [people, ledger, netDues]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const open = (r: Notifications.NotificationResponse | null) => {
      const id = r?.notification.request.content.data?.personId;
      if (typeof id === 'string') router.push({ pathname: '/remind/[id]', params: { id } });
    };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [router]);
  return null;
}

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 400, fade: true });

export default function Root() {
  const [loaded] = useFonts({ Fredoka_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated()); // saved data is read from the phone before any screen shows
  useEffect(() => { if (!hydrated) return useStore.persist.onFinishHydration(() => setHydrated(true)); }, [hydrated]);
  const ready = loaded && hydrated;
  const t = useTheme(); const [intro, setIntro] = useState(true); const done = useCallback(() => setIntro(false), []);
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS === 'web' && typeof document !== 'undefined') { // web has no native splash: fade out the one in index.html
      const el = document.getElementById('splash');
      if (el) { el.style.opacity = '0'; setTimeout(() => el.remove(), 450); }
    }
  }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style={intro || t.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }} />
        <ToastHost />
        <OweAlerts />
        {intro && <AnimatedSplash onDone={done} />}
      </View>
    </SafeAreaProvider>
  );
}
