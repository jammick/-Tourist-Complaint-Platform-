import { useEffect, useId, useRef } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';

export interface SegmentedTabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedTabsProps<T extends string = string> {
  items: readonly SegmentedTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'underline' | 'pill';
  scrollable?: boolean;
  size?: 'desktop' | 'mobile';
  className?: string;
}

export function SegmentedTabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'underline',
  scrollable = false,
  size = 'desktop',
  className,
}: SegmentedTabsProps<T>) {
  const layoutId = useId();
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (scrollable && activeRef.current) {
      activeRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [scrollable, value]);

  const itemHeight = size === 'mobile' ? 'h-11 min-h-[44px]' : 'h-8.5';

  return (
    <div
      role="tablist"
      className={cn(
        variant === 'underline'
          ? 'flex items-center gap-1 border-b border-line'
          : 'inline-flex items-center gap-1 rounded-md bg-subtle border border-line p-1',
        scrollable && 'w-full overflow-x-auto no-scrollbar fade-x-mask pr-4',
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            ref={isActive ? activeRef : undefined}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium',
              'transition-colors duration-[150ms] ease-[cubic-bezier(0.2,0,0,1)]',
              itemHeight,
              variant === 'underline' ? 'px-3 text-[13.5px]' : 'rounded-sm px-3 text-[13.5px]',
              isActive
                ? variant === 'underline'
                  ? 'text-ink font-semibold'
                  : 'text-surface font-semibold'
                : 'text-ink-2 hover:text-ink',
            )}
          >
            {variant === 'pill' && isActive && (
              <motion.span
                layoutId={`pill-${layoutId}`}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className="absolute inset-0 rounded-sm bg-ink shadow-xs"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'relative z-10 inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-xs px-1 text-[11.5px] font-mono-code tabular-nums',
                  isActive
                    ? variant === 'pill'
                      ? 'bg-surface/20 text-surface'
                      : 'bg-ink text-surface'
                    : 'bg-surface text-ink-2 border border-line',
                )}
              >
                {item.count}
              </span>
            )}
            {variant === 'underline' && isActive && (
              <motion.span
                layoutId={`underline-${layoutId}`}
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className="absolute inset-x-1 -bottom-px h-[2px] bg-ink"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
