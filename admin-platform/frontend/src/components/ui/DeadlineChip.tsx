import { AlarmClock, AlertTriangle, Check, Clock, Pause } from 'lucide-react';
import type { UrgencyLevel } from '../../types/case';
import { cn } from '../../utils/cn';

export interface DeadlineChipProps {
  text: string;
  urgency: UrgencyLevel | 'completed' | 'paused';
  paused?: boolean;
  completed?: boolean;
  className?: string;
}

// Spec §2.7 triple-coded deadline chip (tabular-nums)
export function DeadlineChip({
  text,
  urgency,
  paused = false,
  completed = false,
  className,
}: DeadlineChipProps) {
  let toneClass = 'bg-neutral-bg border-neutral-line text-neutral';
  let Icon = Clock;
  let display = text;

  if (paused || urgency === 'paused') {
    toneClass = 'bg-neutral-bg border-neutral-line text-neutral';
    Icon = Pause;
    display = text.includes('暂停') || text.includes('中止') ? text : `计时已暂停 · ${text}`;
  } else if (completed || urgency === 'completed' || text === '按期办结') {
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
        'inline-flex h-6 shrink-0 items-center gap-1 rounded-xs border px-2 text-[12px] whitespace-nowrap font-num tabular-nums',
        toneClass,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{display}</span>
    </span>
  );
}
