import { create } from 'zustand';
import { TODAY } from '../domain/clock';
import { noRepeat, type RepCfg } from '../ui/RepeatEditor';

/** The repeat choices being edited on the Repeat screen. The screen that opened it reads them back when it regains focus. */
interface Draft { cfg: RepCfg; start: string; allowNever: boolean; moveStart: boolean; changed: boolean; open: (d: { cfg: RepCfg; start: string; allowNever: boolean; moveStart: boolean }) => void; edit: (cfg: RepCfg, start?: string) => void; taken: () => void }
export const useRepeatDraft = create<Draft>(set => ({
  cfg: noRepeat, start: TODAY, allowNever: true, moveStart: false, changed: false,
  open: d => set({ ...d, changed: false }),
  edit: (cfg, start) => set(s => ({ cfg, start: start ?? s.start, changed: true })),
  taken: () => set({ changed: false }),
}));
