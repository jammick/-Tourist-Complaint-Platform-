import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import type { DeadlineTone } from '../types/enterprise';
import { cn } from '../utils/cn';

interface TimeLabelProps {
  text: string;
  tone: DeadlineTone;
  className?: string;
}

const TONE_CONFIG: Record<
  DeadlineTone,
  { textClass: string; icon: typeof Clock }
> = {
  normal: {
    textClass: 'text-[#5F6368]',
    icon: Clock,
  },
  warning: {
    textClass: 'text-[#B45309] font-medium',
    icon: Clock,
  },
  overdue: {
    textClass: 'text-[#B91C1C] font-medium',
    icon: AlertCircle,
  },
  completed: {
    textClass: 'text-[#15803D]',
    icon: CheckCircle2,
  },
};

export function TimeLabel({ text, tone, className }: TimeLabelProps) {
  const config = TONE_CONFIG[tone];
  const Icon = config.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[13px] tabular-nums whitespace-nowrap',
        config.textClass,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
