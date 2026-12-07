import type { UrgencyLevel } from '../types/case';
import { cn } from '../utils/cn';

interface TimeLabelProps {
  text: string;
  urgency: UrgencyLevel;
  paused?: boolean;
  className?: string;
}

/**
 * Site-wide canonical time/deadline column.
 * Uniform right-aligned tabular-nums plain text — no bordered pills.
 */
export function TimeLabel({ text, urgency, paused, className }: TimeLabelProps) {
  const colorClass = paused
    ? 'text-[#5F6368]'
    : urgency === 'overdue'
      ? 'text-[#C5221F] font-medium'
      : urgency === 'near_due'
        ? 'text-[#B06000] font-medium'
        : 'text-[#5F6368]';

  return (
    <span className={cn('tabular-nums text-[13px] whitespace-nowrap text-right', colorClass, className)}>
      {paused ? `计时中止 · ${text}` : text}
    </span>
  );
}
