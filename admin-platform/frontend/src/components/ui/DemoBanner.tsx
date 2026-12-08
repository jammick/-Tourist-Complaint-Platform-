import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface DemoBannerProps {
  rightSlot?: ReactNode;
  compactText?: boolean;
  className?: string;
}

// NFR-08 演示标识: persistent 28px neutral simulation environment strip
export function DemoBanner({
  rightSlot,
  compactText = false,
  className,
}: DemoBannerProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex h-7 shrink-0 items-center justify-between border-b border-line bg-subtle px-4 lg:px-6 text-[12px] leading-none text-ink-2',
        !rightSlot && 'justify-center',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />
        <span>{compactText ? '演示环境 · 数据为模拟' : '演示环境 · 所有数据均为模拟'}</span>
      </span>
      {rightSlot && (
        <span className="hidden sm:inline-flex items-center gap-2 text-ink-3 whitespace-nowrap">
          {rightSlot}
        </span>
      )}
    </div>
  );
}

interface DemoBadgeProps {
  label?: string;
  className?: string;
}

export function DemoBadge({ label = '演示模拟', className }: DemoBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center rounded-xs border border-neutral-line bg-neutral-bg px-1.5 text-[12px] font-medium leading-none text-neutral whitespace-nowrap',
        className,
      )}
    >
      {label}
    </span>
  );
}
