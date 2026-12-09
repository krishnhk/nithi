import { create } from 'zustand';

/** Whether the floating + button is tucked away. Scrolling down hides it, scrolling up (or reaching the top) brings it back. */
export const useFab = create<{ hidden: boolean; setHidden: (h: boolean) => void }>(set => ({ hidden: false, setHidden: hidden => set(s => (s.hidden === hidden ? s : { hidden })) }));
