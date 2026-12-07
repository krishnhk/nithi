import { goBack } from '../lib/nav';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Full-screen form shell: close button + title, keyboard-aware scroll body. */
export function FormScreen({ title, children, onClose, footer }: { title: string; children: React.ReactNode; onClose?: () => void; footer?: React.ReactNode }) {
  const t = useTheme(); const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10 }}>
          <Pressable onPress={onClose ?? (() => goBack(router))} hitSlop={10} accessibilityLabel="Close" style={{ padding: 8 }}><Icon name="x" size={22} /></Pressable>
          <Txt v="title">{title}</Txt>
        </View>
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}>{children}</ScrollView>
        {footer ? <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14, borderTopWidth: 1, borderTopColor: t.line }}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
