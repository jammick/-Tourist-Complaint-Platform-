import { cn } from '../../utils/cn';

export interface CategorySegment {
  label: string;
  value: number;
  colorClass: string;
  dotClass: string;
}

interface CategoryBarProps {
  segments: CategorySegment[];
  className?: string;
}

// Tremor-Raw-inspired pure Tailwind CategoryBar with accessible legend (color + label + count)
export function CategoryBar({ segments, className }: CategoryBarProps) {
  const total = Math.max(
    1,
    segments.reduce((acc, s) => acc + s.value, 0),
  );

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-subtle gap-0.5"
        role="img"
        aria-label="办理状态构成比例条"
      >
        {segments
          .filter((s) => s.value > 0)
          .map((seg) => (
            <div
              key={seg.label}
              className={cn('h-full transition-[width] duration-300', seg.colorClass)}
              style={{ width: `${(seg.value / total) * 100}%` }}
              title={`${seg.label}: ${seg.value}`}
            />
          ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {segments.map((seg) => (
          <div key={seg.label} className="inline-flex items-center gap-1.5 text-[13px] text-ink-2">
            <span className={cn('h-2 w-2 rounded-full shrink-0', seg.dotClass)} aria-hidden="true" />
            <span>{seg.label}</span>
            <span className="font-num tabular-nums font-medium text-ink">{seg.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
