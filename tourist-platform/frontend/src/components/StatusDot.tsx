import type { CaseStatus } from '../types/complaint';
import { cn } from '../utils/cn';

const STATUS_DOT_COLOR: Record<CaseStatus, string> = {
  待受理: 'bg-[#1A73E8]',
  处理中: 'bg-[#1A73E8]',
  调解中: 'bg-[#B06000]',
  已移送: 'bg-[#5F6368]',
  已结案: 'bg-[#137333]',
};

interface StatusDotProps {
  status: CaseStatus;
  className?: string;
}

export function StatusDot({ status, className }: StatusDotProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[14px] font-medium leading-5 text-[#202124]',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STATUS_DOT_COLOR[status])}
      />
      <span>{status}</span>
    </span>
  );
}
