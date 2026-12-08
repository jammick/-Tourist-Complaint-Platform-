import { AlarmClock, AlertTriangle, Check, Clock, Pause } from 'lucide-react';
import type { TimeUrgency } from '../../types/complaint';
import { cn } from '../../utils/cn';

export function DeadlineChip({
  text,
  urgency,
  paused = false,
  className,
}: {
  text: string;
  urgency: TimeUrgency | 'paused';
  paused?: boolean;
  className?: string;
}) {
  let toneClass = 'bg-neutral-bg border-neutral-line text-neutral';
  let Icon = Clock;

  if (paused || urgency === 'paused') {
    toneClass = 'bg-neutral-bg border-neutral-line text-neutral';
    Icon = Pause;
  } else if (urgency === 'completed') {
    toneClass = 'bg-success-bg border-success-line text-success';
    Icon = Check;
  } else if (urgency === 'overdue') {
    toneClass = 'bg-danger-bg border-danger-line text-danger font-medium';
    Icon = AlertTriangle;
  } else if (urgency === 'near_due') {
    toneClass = 'bg-warning-bg border-warning-line text-warning font-medium';
    Icon = AlarmClock;
  }

  return (
    <span
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1 rounded-xs border px-2 text-[12px] whitespace-nowrap font-num tabular-nums',
        toneClass,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
