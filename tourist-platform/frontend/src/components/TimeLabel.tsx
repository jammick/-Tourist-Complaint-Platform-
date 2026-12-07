import type { TimeInfo, TimeUrgency } from '../types/complaint';
import { cn } from '../utils/cn';

const URGENCY_COLOR: Record<TimeUrgency, string> = {
  normal: 'text-[#5F6368]',
  completed: 'text-[#5F6368]',
  near_due: 'text-[#B06000]',
  overdue: 'text-[#C5221F]',
};

interface TimeLabelProps {
  timeInfo: TimeInfo;
  className?: string;
}

export function TimeLabel({ timeInfo, className }: TimeLabelProps) {
  return (
    <span
      className={cn(
        'tabular-nums text-[13px] font-medium leading-5',
        URGENCY_COLOR[timeInfo.urgency],
        className,
      )}
    >
      {timeInfo.text}
    </span>
  );
}
