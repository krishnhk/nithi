import { View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Button } from './Button';
import { Icon } from './Icon';
import { Popup } from './Popup';
import { Txt } from './Txt';

/** Delete confirmation: a warning badge, one line on what goes, and Cancel beside the red confirm button. */
export function ConfirmPopup({ visible, title, detail, confirmLabel = 'Yes, delete', onConfirm, onCancel }: { visible: boolean; title: string; detail: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  const t = useTheme();
  return (
    <Popup visible={visible} onClose={onCancel} title={title} action={<View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.danger + '22', alignItems: 'center', justifyContent: 'center' }}><Icon name="alert-triangle" size={16} color={t.danger} /></View>}>
      <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>{detail}</Txt>
      <View style={{ flexDirection: 'row', gap: 10, paddingBottom: 8 }}>
        <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={onCancel} /></View>
        <View style={{ flex: 1 }}><Button label={confirmLabel} variant="danger" onPress={onConfirm} /></View>
      </View>
    </Popup>
  );
}
