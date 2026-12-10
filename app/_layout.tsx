import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { ToastHost } from '../src/ui/Toast';
import { Redirect, Stack, usePathname, useRouter } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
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
import { useStore } from '../src/store/useStore';
import { BlurTargetView } from 'expo-blur';
import { BlurTargetContext } from '../src/ui/Popup';

/** Keeps "X owes you" notifications in step with the ledger, and opens the person's reminder when one is tapped. */
function OweAlerts() {
  const router = useRouter(), people = useStore(s => s.people), ledger = useStore(s => s.ledger);
  useEffect(() => { syncOweAlerts(people, ledger).catch(() => {}); }, [people, ledger]);
  useEffect(() => { // old notifications go once the saved data is loaded
    const prune = () => useStore.getState().pruneNotices();
    if (useStore.persist.hasHydrated()) prune(); else return useStore.persist.onFinishHydration(prune);
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    // Every notification the app shows is also kept in the Notifications screen.
    const keep = (n: Notifications.Notification) => {
      const { identifier, content } = n.request, personId = content.data?.personId;
      if (identifier.startsWith('daily-log-')) return; // the daily spending reminder is a nudge, not something to keep
      useStore.getState().addNotice({
        id: `${identifier}@${n.date}`, title: content.title ?? 'nithi', body: content.body ?? '', at: new Date(n.date).toISOString(),
        kind: identifier.startsWith('owe-') ? 'owed' : 'other', personId: typeof personId === 'string' ? personId : undefined,
      });
    };
    const open = (r: Notifications.NotificationResponse | null) => {
      if (!r) return;
      keep(r.notification);
      const id = r.notification.request.content.data?.personId;
      if (typeof id === 'string') router.push({ pathname: '/remind/[id]', params: { id } });
    };
    Notifications.getPresentedNotificationsAsync().then(l => l.forEach(keep)).catch(() => {});
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const a = Notifications.addNotificationReceivedListener(keep), b = Notifications.addNotificationResponseReceivedListener(open);
    return () => { a.remove(); b.remove(); };
  }, [router]);
  return null;
}

const ROTATABLE = ['/', '/transactions', '/insights', '/accounts', '/settings', '/yearly'];

/** The app stays upright, except on the main tabs: turning the phone sideways there opens the yearly graph, and turning it back returns. */
function RotateToGraph() {
  const router = useRouter(), path = usePathname(), { width, height } = useWindowDimensions(), landscape = width > height;
  const auto = useRef(false), muted = useRef(false), prev = useRef(path);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    (ROTATABLE.includes(path) ? ScreenOrientation.unlockAsync() : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)).catch(() => {});
  }, [path]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const left = prev.current === '/yearly' && path !== '/yearly'; prev.current = path;
    if (!landscape) { muted.current = false; if (path === '/yearly' && auto.current) { auto.current = false; if (router.canGoBack()) router.back(); else router.replace('/'); } return; }
    if (left) { muted.current = true; auto.current = false; return; } // backed out of the graph while still sideways: stay put until the phone is turned back
    if (!muted.current && ROTATABLE.includes(path) && path !== '/yearly') { auto.current = true; router.push('/yearly'); }
  }, [landscape, path, router]);
  return null;
}

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 400, fade: true });

export default function Root() {
  const [loaded] = useFonts({ Fredoka_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated()); // saved data is read from the phone before any screen shows
  useEffect(() => { if (!hydrated) return useStore.persist.onFinishHydration(() => setHydrated(true)); }, [hydrated]);
  const ready = loaded && hydrated;
  const onboarded = useStore(s => s.settings.onboarded);
  const t = useTheme(); const [intro, setIntro] = useState(true); const done = useCallback(() => setIntro(false), []);
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS === 'web' && typeof document !== 'undefined') { // web has no native splash: fade out the one in index.html
      const el = document.getElementById('splash');
      if (el) { el.style.opacity = '0'; setTimeout(() => el.remove(), 450); }
    }
  }, [ready]);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style={intro || t.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <BlurTargetContext.Provider value={blurTarget}>
        <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
          <Stack.Screen name="yearly" options={{ animation: 'fade', animationDuration: 220 }} />{/* a fade, not a slide, so turning the phone sideways feels like one smooth change */}
        </Stack>
        </BlurTargetView>
        </BlurTargetContext.Provider>
        <ToastHost />
        <OweAlerts />
        <RotateToGraph />
        {!onboarded && <Redirect href="/welcome" />}
        {intro && <AnimatedSplash onDone={done} />}
      </View>
    </SafeAreaProvider>
  );
}
