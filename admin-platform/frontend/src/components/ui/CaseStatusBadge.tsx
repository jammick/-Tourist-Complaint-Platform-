import {
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  GitBranch,
  Handshake,
  Inbox,
  PauseCircle,
  RotateCcw,
  Scale,
  Search,
  Send,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../utils/cn';

type ToneFamily = 'info' | 'warning' | 'teal' | 'success' | 'violet' | 'neutral';

interface StatusVisual {
  family: ToneFamily;
  icon: LucideIcon;
  label?: string;
}

// Spec §2.6 single source of truth for status triple-encoding (color + icon + text)
const STATUS_MAP: Record<string, StatusVisual> = {
  待受理: { family: 'info', icon: Inbox },
  待补正: { family: 'warning', icon: FileWarning },
  待分派: { family: 'info', icon: GitBranch },
  管辖争议: { family: 'warning', icon: Scale },
  管辖争议中: { family: 'warning', icon: Scale },
  办理中: { family: 'info', icon: Search },
  处理中: { family: 'info', icon: Search },
  调解中: { family: 'teal', icon: Handshake },
  已中止: { family: 'neutral', icon: PauseCircle },
  待结案: { family: 'teal', icon: ClipboardCheck },
  已结案: { family: 'success', icon: CheckCircle2 },
  不予受理: { family: 'neutral', icon: XCircle },
  已移送: { family: 'violet', icon: Send },
  复核中: { family: 'warning', icon: RotateCcw },
};

const FAMILY_CLASSES: Record<ToneFamily, string> = {
  info: 'bg-info-bg border-info-line text-info',
  warning: 'bg-warning-bg border-warning-line text-warning',
  teal: 'bg-teal-bg border-teal-line text-teal',
  success: 'bg-success-bg border-success-line text-success',
  violet: 'bg-violet-bg border-violet-line text-violet',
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
