import {
  CheckCircle2,
  Clock,
  Handshake,
  Search,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../utils/cn';

type ToneFamily = 'info' | 'warning' | 'teal' | 'success' | 'neutral';

interface StatusVisual {
  family: ToneFamily;
  icon: LucideIcon;
  label?: string;
}

// 四态唯一视觉真值：待处理 / 协商中 / 已和解 / 未达成
const STATUS_MAP: Record<string, StatusVisual> = {
  待处理: { family: 'neutral', icon: Clock },
  协商中: { family: 'teal', icon: Handshake },
  已和解: { family: 'success', icon: CheckCircle2 },
  未达成: { family: 'warning', icon: XCircle },
};

const FAMILY_CLASSES: Record<ToneFamily, string> = {
  info: 'bg-info-bg border-info-line text-info',
  warning: 'bg-warning-bg border-warning-line text-warning',
  teal: 'bg-ink border-ink text-surface',
  success: 'bg-success-bg border-success-line text-success',
  neutral: 'bg-neutral-bg border-neutral-line text-neutral',
};

export interface CaseStatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  highlight?: boolean;
  className?: string;
}

export function CaseStatusBadge({
  status,
  size = 'sm',
  highlight = false,
  className,
}: CaseStatusBadgeProps) {
  const cfg = STATUS_MAP[status] ?? { family: 'neutral' as ToneFamily, icon: Search };
  const Icon = cfg.icon;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-xs border font-medium whitespace-nowrap',
        'transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
        size === 'md' ? 'h-7 px-2.5 text-[13px]' : 'h-6 px-2 text-[12px]',
        FAMILY_CLASSES[cfg.family],
        highlight && 'ring-2 ring-brand-600/30',
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{cfg.label ?? status}</span>
    </span>
  );
}
