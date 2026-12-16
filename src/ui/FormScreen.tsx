import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

/** Full-screen form shell: title and a keyboard-aware scroll body. Leaving is the system back. */
export function FormScreen({ title, children, footer, center, gap = 16 }: { title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; /** Centre the title. */ center?: boolean; /** Space between the blocks of the form. */ gap?: number }) {
  const t = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 14 }}>
          {typeof title === 'string' ? <Txt v="title" style={center ? { textAlign: 'center' } : undefined}>{title}</Txt> : title}
        </View>
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, gap }}>
          {children}
          {footer ? <View style={{ marginTop: 8 }}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
