import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { clearPin } from '../src/lib/pin';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { ScreenTitle } from '../src/ui/ScreenTitle';
import { Card } from '../src/ui/Card';
import { Icon } from '../src/ui/Icon';
import { PinSteps, type PinMode } from '../src/ui/PinFlow';
import { toast } from '../src/ui/Toast';
import { Row } from '../src/ui/SettingsRow';


/** Protect the app with a 4 digit PIN. Off until the person sets one. */
export default function AppLockScreen() {
  const t = useTheme(), router = useRouter(), { settings, setAppLock } = useStore();
  const [flow, setFlow] = useState<null | { mode: PinMode; title: string; then: () => void }>(null);
  const on = !!settings.appLock;
  return (
    <Screen header={<ScreenTitle title="App lock" />}>
      {flow ? (
        <View style={{ flex: 1, alignItems: 'center', paddingBottom: 8 }}>
          <View style={{ flex: 1 }} />
          <View style={{ alignItems: 'center', gap: 8, marginBottom: 26 }}>
            <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={flow.mode === 'verify' ? 'unlock' : 'key'} size={24} color={t.accent} /></View>
            <Txt v="h" style={{ fontSize: 18 }}>{flow.title}</Txt>
          </View>
          <PinSteps mode={flow.mode} onDone={() => { flow.then(); setFlow(null); }} />
          <Pressable onPress={() => setFlow(null)} accessibilityRole="button" accessibilityLabel="Cancel" hitSlop={10} style={{ paddingVertical: 12 }}><Txt v="semi" color="muted">Cancel</Txt></Pressable>
          <View style={{ flex: 1 }} />
        </View>
      ) : on ? (
        <View style={{ flex: 1 }}>
          <View style={{ alignItems: 'center', paddingTop: 18, paddingBottom: 26, gap: 4 }}>
            <View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}><Icon name="lock" size={26} color={t.accent} /></View>
            <Txt v="h" style={{ fontSize: 18 }}>App lock is on</Txt>
            <Txt v="caption" color="muted">PIN needed when nithi opens</Txt>
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 12 }}>{[0, 1, 2, 3].map(i => <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: t.accent }} />)}</View>
          </View>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            <Row icon="key" title="Change PIN" onPress={() => setFlow({ mode: 'change', title: 'Change PIN', then: () => {} })} last />
          </Card>
          <Pressable onPress={() => setFlow({ mode: 'verify', title: 'Turn off app lock', then: () => { clearPin(); setAppLock(false); if (router.canGoBack()) router.back(); else router.replace('/settings'); toast('App lock turned off'); } })} accessibilityRole="button" accessibilityLabel="Turn off app lock" hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 16 }}>
            <Txt v="semi" color="danger">Turn off app lock</Txt>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', paddingBottom: 8 }}>
          <View style={{ flex: 1 }} />
          <View style={{ alignItems: 'center', gap: 8, marginBottom: 26 }}>
            <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="lock" size={24} color={t.accent} /></View>
            <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Ask for a PIN whenever nithi opens.</Txt>
          </View>
          <PinSteps mode="set" onDone={() => setAppLock(true)} />
          <View style={{ flex: 1 }} />
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 12 }}>There is no way to reset a forgotten PIN. Keep a backup of your data.</Txt>
        </View>
      )}
    </Screen>
  );
}
