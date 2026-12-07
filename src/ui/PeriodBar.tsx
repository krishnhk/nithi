import { View } from 'react-native';
import { TODAY } from '../domain/clock';
import { monthOf, mShort, shiftMonth } from '../domain/dates';
import { RANGES, RANGE_LABELS, RangeKey, rangeLabel } from '../domain/ranges';
import { PeriodStepper } from './PeriodStepper';
import { DropdownMenu } from './DropdownMenu';
import { Txt } from './Txt';

/** Period controls: stepper on the left, "View by" dropdown (Month / Year / All time) on the right. */
export function PeriodBar({ range, anchor, onRange, onAnchor }: { range: RangeKey; anchor: string; onRange: (r: RangeKey) => void; onAnchor: (a: string) => void }) {
  const step = range === 'year' ? 12 : 1;
  const nextDisabled = range === 'year' ? shiftMonth(anchor, 12).slice(0, 4) > TODAY.slice(0, 4) : shiftMonth(anchor, 1) > monthOf(TODAY);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 40 }}>
      {range === 'all' ? <Txt v="label" color="muted">Everything recorded</Txt>
        : <PeriodStepper minWidth={78} label={range === 'month' ? mShort(anchor) : rangeLabel(range, anchor)} onPrev={() => onAnchor(shiftMonth(anchor, -step))} onNext={() => onAnchor(shiftMonth(anchor, step))} nextDisabled={nextDisabled} />}
      <DropdownMenu label="View by" value={RANGES.find(r => r.key === range)!.label} options={RANGE_LABELS} onChange={l => onRange(RANGES.find(r => r.label === l)!.key)} />
    </View>
  );
}
