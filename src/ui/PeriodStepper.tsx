import { Pressable, View } from 'react-native';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** ‹ December 2026 › — previous/next period control. */
export function PeriodStepper({ label, onPrev, onNext, nextDisabled, minWidth = 104 }: { label: string; onPrev: () => void; onNext: () => void; nextDisabled?: boolean; minWidth?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginHorizontal: -6 }}>
      <Pressable onPress={onPrev} hitSlop={10} accessibilityLabel="Previous" style={{ padding: 6 }}><Icon name="chevron-left" size={16} /></Pressable>
      <Txt v="h" style={{ fontSize: 15, minWidth, textAlign: 'center' }}>{label}</Txt>
      <Pressable onPress={onNext} disabled={nextDisabled} hitSlop={10} accessibilityLabel="Next" style={{ padding: 6, opacity: nextDisabled ? 0.3 : 1 }}><Icon name="chevron-right" size={16} /></Pressable>
    </View>
  );
}
