/** Lets any screen tell open chart tooltips that the user touched somewhere else, without taking the touch away from what was tapped.
 *  A control that opens another screen calls `holdTips` as it is pressed, so the tooltip stays until that screen is on top and is cleared when you come back. */
const listeners = new Set<() => void>();
let held = false;
export const onTipDismiss = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const holdTips = () => { held = true; setTimeout(() => { held = false; }, 700); };
export const dismissTips = () => { if (held) { held = false; return; } listeners.forEach(f => f()); };
