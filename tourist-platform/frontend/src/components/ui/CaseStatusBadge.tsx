import {
  CheckCircle2,
  Clock,
  Handshake,
  Search,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../utils/cn';

type ToneFamily = 'warning' | 'teal' | 'success' | 'neutral';

interface StatusVisual {
  family: ToneFamily;
  icon: LucideIcon;
}

const STATUS_MAP: Record<string, StatusVisual> = {
  待处理: { family: 'neutral', icon: Clock },
  协商中: { family: 'teal', icon: Handshake },
  已和解: { family: 'success', icon: CheckCircle2 },
  未达成: { family: 'warning', icon: XCircle },
};

const FAMILY_CLASSES: Record<ToneFamily, string> = {
  warning: 'bg-warning-bg border-warning-line text-warning',
  teal: 'bg-ink border-ink text-surface',
  success: 'bg-success-bg border-success-line text-success',
  neutral: 'bg-neutral-bg border-neutral-line text-neutral',
};

export function CaseStatusBadge({
  status,
  size = 'sm',
  className,
}: {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const cfg = STATUS_MAP[status] ?? { family: 'neutral' as ToneFamily, icon: Search };
  const Icon = cfg.icon;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-xs border font-medium whitespace-nowrap',
        size === 'md' ? 'h-7 px-2.5 text-[13px]' : 'h-6 px-2 text-[12px]',
        FAMILY_CLASSES[cfg.family],
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
