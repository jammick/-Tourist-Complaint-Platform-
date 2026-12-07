import type { CaseStatus } from '../types/enterprise';
import { cn } from '../utils/cn';

interface StatusDotProps {
  status: CaseStatus;
  className?: string;
}

const STATUS_DOT_MAP: Record<CaseStatus, { dotClass: string; textClass: string }> = {
  待受理: {
    dotClass: 'bg-[#1A73E8]',
    textClass: 'text-[#202124]',
  },
  处理中: {
    dotClass: 'bg-[#155EAA]',
    textClass: 'text-[#202124]',
  },
  调解中: {
    dotClass: 'bg-[#0F766E]',
    textClass: 'text-[#202124]',
  },
  已移送: {
    dotClass: 'bg-[#6D28D9]',
    textClass: 'text-[#202124]',
  },
  已结案: {
    dotClass: 'bg-[#15803D]',
    textClass: 'text-[#202124]',
  },
};

export function StatusDot({ status, className }: StatusDotProps) {
  const style = STATUS_DOT_MAP[status];
  return (
    <span className={cn('inline-flex items-center gap-2 text-[13px] font-normal', style.textClass, className)}>
      <span
        className={cn('inline-block h-[6px] w-[6px] shrink-0 rounded-full', style.dotClass)}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}
