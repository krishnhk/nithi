import { useState } from 'react';
import { View } from 'react-native';
import { setPin as savePin } from '../lib/pin';
import { Popup } from './Popup';
import { PinPad } from './PinPad';
import { Txt } from './Txt';
import { usePinCheck } from './AppLock';

export type PinMode = 'set' | 'verify' | 'change';
type Step = 'old' | 'new' | 'confirm';

/** The PIN steps without a frame: set a new PIN (type it twice), check the current one, or change it. */
export function PinSteps({ mode, onDone }: { mode: PinMode; onDone: () => void }) {
  const [step, setStep] = useState<Step>(mode === 'set' ? 'new' : 'old'), [first, setFirst] = useState(''), [pin, setPin] = useState(''), [mismatch, setMismatch] = useState(false), c = usePinCheck();
  const hint = step === 'old' ? 'Enter your current PIN' : step === 'new' ? 'Choose a 4 digit PIN' : 'Type it again to confirm';
  const type = (v: string) => {
    setPin(v); c.clear(); setMismatch(false);
    if (v.length < 4) return;
    if (step === 'old') c.check(v).then(ok => { setPin(''); if (!ok) return; if (mode === 'verify') onDone(); else setStep('new'); });
    else if (step === 'new') { setFirst(v); setPin(''); setStep('confirm'); }
    else if (v === first) savePin(v).then(onDone);
    else { setMismatch(true); setPin(''); setFirst(''); setStep('new'); }
  };
  return (
    <View style={{ alignItems: 'center', paddingBottom: 12, gap: 14 }}>
      <Txt v="caption" color="muted" style={{ fontSize: 14 }}>{hint}</Txt>
      <PinPad value={pin} onChange={type} error={mismatch ? 'PINs did not match, try again' : c.error} disabled={c.locked} />
    </View>
  );
}

/** The same steps in a popup. Mount it only while it is open. */
export function PinFlow({ mode, title, onClose, onDone }: { mode: PinMode; title: string; onClose: () => void; onDone: () => void }) {
  return <Popup visible onClose={onClose} title={title}><PinSteps mode={mode} onDone={onDone} /></Popup>;
}
