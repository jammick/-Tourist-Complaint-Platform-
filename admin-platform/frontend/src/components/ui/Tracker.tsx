import * as Tooltip from '@radix-ui/react-tooltip';
import { cn } from '../../utils/cn';

export type TrackerTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface TrackerBlock {
  key: string;
  tone: TrackerTone;
  tooltip: string;
}

interface TrackerProps {
  data: TrackerBlock[];
  className?: string;
}

const TONE_CLASS: Record<TrackerTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  neutral: 'bg-line-strong',
};

// Tremor-Raw-inspired 30-day SLA compliance Tracker with Radix Tooltip
export function Tracker({ data, className }: TrackerProps) {
  return (
    <Tooltip.Provider delayDuration={120}>
      <div className={cn('flex h-8 w-full items-stretch gap-1', className)}>
        {data.map((item) => (
          <Tooltip.Root key={item.key}>
            <Tooltip.Trigger asChild>
              <button
                type="button"
                aria-label={item.tooltip}
                className={cn(
                  'h-full flex-1 rounded-xs transition-opacity duration-[140ms] hover:opacity-80 focus-visible:opacity-90',
                  TONE_CLASS[item.tone],
                )}
              />
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                sideOffset={6}
                className="z-50 rounded-sm border border-line-strong bg-ink px-2.5 py-1.5 text-[12px] text-surface shadow-md font-num tabular-nums"
              >
                {item.tooltip}
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        ))}
      </div>
    </Tooltip.Provider>
  );
}
