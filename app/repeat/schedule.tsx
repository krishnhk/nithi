import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useRepeatDraft } from '../../src/store/repeatDraft';
import { TODAY } from '../../src/domain/clock';
import { goBack } from '../../src/lib/nav';
import { FormScreen } from '../../src/ui/FormScreen';
import { RepeatEditor } from '../../src/ui/RepeatEditor';
import { Button } from '../../src/ui/Button';

/** How a transaction repeats. The choices are kept in the draft store and read back by the screen that opened this one. */
export default function RepeatSchedule() {
  const router = useRouter(), { cfg, start: s0, allowNever, moveStart, edit } = useRepeatDraft(), start = s0 || TODAY; // empty only if this screen was opened directly, with no form behind it
  return (
    <FormScreen title="Repeat" center footer={<View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={() => { useRepeatDraft.getState().taken(); goBack(router); }} /></View><View style={{ flex: 1 }}><Button label="Done" onPress={() => goBack(router)} /></View></View>}>
      <RepeatEditor value={cfg} onChange={c => edit(c)} start={start} allowNever={allowNever} onStart={moveStart ? d => edit(cfg, d) : undefined} />
    </FormScreen>
  );
}
