import { AlarmClock, AlertTriangle, Check, Clock, Pause } from 'lucide-react';
import type { DeadlineTone } from '../../types/enterprise';
import { cn } from '../../utils/cn';

export interface DeadlineChipProps {
  text: string;
  tone: DeadlineTone | 'near_due' | 'paused';
  className?: string;
}

export function DeadlineChip({ text, tone, className }: DeadlineChipProps) {
  let toneClass = 'bg-neutral-bg border-neutral-line text-neutral';
  let Icon = Clock;

  if (tone === 'paused') {
    toneClass = 'bg-neutral-bg border-neutral-line text-neutral';
    Icon = Pause;
  } else if (tone === 'completed') {
    toneClass = 'bg-success-bg border-success-line text-success';
    Icon = Check;
  } else if (tone === 'overdue') {
    toneClass = 'bg-danger-bg border-danger-line text-danger font-medium';
    Icon = AlertTriangle;
  } else if (tone === 'warning' || tone === 'near_due') {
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
      <span>{text}</span>
    </span>
  );
}
