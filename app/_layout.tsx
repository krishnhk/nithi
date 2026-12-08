import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { ToastHost } from '../src/ui/Toast';
import { Stack } from 'expo-router';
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
        {intro && <AnimatedSplash onDone={done} />}
      </View>
    </SafeAreaProvider>
  );
}
