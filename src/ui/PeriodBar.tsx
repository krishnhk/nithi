import { View } from 'react-native';
import { TODAY } from '../domain/clock';
import { monthOf, mShort, shiftMonth } from '../domain/dates';
import { RANGES, RangeKey, rangeLabel } from '../domain/ranges';
import { PeriodStepper } from './PeriodStepper';
import { DropdownMenu } from './DropdownMenu';
import { Txt } from './Txt';

/** Period controls: stepper on the left, "View by" dropdown (Month / Year / All time) on the right. */
export function PeriodBar({ range, anchor, onRange, onAnchor, choices = RANGES.map(r => r.key) }: { range: RangeKey; anchor: string; onRange?: (r: RangeKey) => void; onAnchor: (a: string) => void; /** Which ranges can be picked; with a single one the dropdown is hidden. */ choices?: RangeKey[] }) {
  const step = range === 'year' ? 12 : 1;
  const nextDisabled = range === 'year' ? shiftMonth(anchor, 12).slice(0, 4) > TODAY.slice(0, 4) : shiftMonth(anchor, 1) > monthOf(TODAY);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44 }}>
      {choices.length > 1 ? <DropdownMenu label="View by" value={RANGES.find(r => r.key === range)!.label} options={RANGES.filter(r => choices.includes(r.key)).map(r => r.label)} onChange={l => onRange?.(RANGES.find(r => r.label === l)!.key)} /> : <View />}
      {range === 'all' ? <Txt v="label" color="muted">Everything recorded</Txt>
        : <PeriodStepper minWidth={64} label={range === 'month' ? mShort(anchor) : rangeLabel(range, anchor)} onPrev={() => onAnchor(shiftMonth(anchor, -step))} onNext={() => onAnchor(shiftMonth(anchor, step))} nextDisabled={nextDisabled} />}
    </View>
  );
}

/** Swipe handlers for a Screen, matching the stepper: right goes back a month or year, left goes forward (not past today). Nothing for "all time". */
export function periodSwipe(range: RangeKey, anchor: string, setAnchor: (a: string) => void) {
  if (range === 'all') return {};
  const step = range === 'year' ? 12 : 1;
  const nextOk = range === 'year' ? shiftMonth(anchor, 12).slice(0, 4) <= TODAY.slice(0, 4) : shiftMonth(anchor, 1) <= monthOf(TODAY);
  return { onSwipePrev: () => setAnchor(shiftMonth(anchor, -step)), onSwipeNext: nextOk ? () => setAnchor(shiftMonth(anchor, step)) : undefined };
}
