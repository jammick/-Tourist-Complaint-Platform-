import { cn } from '../../utils/cn';

export interface BarListItem {
  name: string;
  value: number;
  hint?: string;
}

interface BarListProps {
  data: BarListItem[];
  onSelect?: (name: string) => void;
  className?: string;
}

// Tremor-Raw-inspired pure Tailwind horizontal BarList (no Recharts dependency)
export function BarList({ data, onSelect, className }: BarListProps) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className={cn('space-y-2.5', className)}>
      {data.map((item) => {
        const pct = Math.max(6, Math.round((item.value / max) * 100));
        const inner = (
          <div className="relative flex h-9 w-full items-center justify-between overflow-hidden rounded-sm bg-canvas px-3">
            <div
              className="absolute inset-y-0 left-0 rounded-sm bg-brand-100 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${pct}%` }}
              aria-hidden="true"
            />
            <span className="relative z-10 truncate text-[14px] font-medium text-ink pr-3">
              {item.name}
            </span>
            <span className="relative z-10 shrink-0 font-num tabular-nums text-[14px] font-semibold text-ink">
              {item.value}
              {item.hint && (
                <span className="ml-1 text-[12px] font-normal text-ink-2">{item.hint}</span>
              )}
            </span>
          </div>
        );

        if (onSelect) {
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onSelect(item.name)}
              className="block w-full text-left rounded-sm transition-opacity hover:opacity-90"
            >
              {inner}
            </button>
          );
        }

        return <div key={item.name}>{inner}</div>;
      })}
    </div>
  );
}
