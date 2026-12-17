import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Small physical feedback for taps that matter. Does nothing on the web, and never throws (a phone without a vibration motor is fine). */
const run = (f: () => Promise<void>) => { if (Platform.OS === 'web') return; f().catch(() => {}); };
export const haptic = {
  /** Switching a tab, option or toggle. */
  select: () => run(() => Haptics.selectionAsync()),
  /** Picking something up (starting a drag). */
  lift: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Something was saved. */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** A destructive action was confirmed. */
  warn: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
