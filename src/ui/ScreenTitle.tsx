import { View } from 'react-native';
import { BackButton } from './BackButton';
import { Txt } from './Txt';

/** Header for screens opened from another screen: back arrow at the left edge, title centred. */
export function ScreenTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 0 }}><BackButton /></View>
      <Txt v="title" numberOfLines={1} style={{ fontSize: 22, letterSpacing: -0.6, paddingHorizontal: 44 }}>{title}</Txt>
      {right ? <View style={{ position: 'absolute', right: 0 }}>{right}</View> : null}
    </View>
  );
}
