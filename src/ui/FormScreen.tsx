import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

/** Full-screen form shell: title and a keyboard-aware scroll body. Leaving is the system back. */
export function FormScreen({ title, children, footer }: { title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const t = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 10 }}>
          <Txt v="title">{title}</Txt>
        </View>
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}>{children}{footer ? <View style={{ paddingTop: 8 }}>{footer}</View> : null}</ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
