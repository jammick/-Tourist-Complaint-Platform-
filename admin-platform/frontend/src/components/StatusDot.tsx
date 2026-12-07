import type { CaseStatus } from '../types/case';
import { cn } from '../utils/cn';

const STATUS_DOT_COLOR: Record<CaseStatus, string> = {
  待受理: 'bg-[#5F6368]',
  处理中: 'bg-[#1A73E8]',
  调解中: 'bg-[#007B83]',
  已移送: 'bg-[#5F6368]',
  已结案: 'bg-[#137333]',
};

interface StatusDotProps {
  status: CaseStatus;
  className?: string;
}

/**
 * Site-wide canonical status indicator (5 statuses only).
 * 6px colored dot + plain #202124 text — no pill clutter.
 */
export function StatusDot({ status, className }: StatusDotProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-2 text-[14px] text-[#202124] whitespace-nowrap', className)}
    >
      <span
        aria-hidden="true"
        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STATUS_DOT_COLOR[status])}
      />
      <span>{status}</span>
    </span>
  );
}
