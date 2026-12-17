import { AccessibilityInfo } from 'react-native';

/** Follows the phone's "remove animations" setting. */
let reduced = false;
AccessibilityInfo.isReduceMotionEnabled().then(v => { reduced = v; }).catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', v => { reduced = v; });
/** An animation length that collapses to nothing when the user has turned animations off. */
export const ms = (n: number) => (reduced ? 0 : n);
