import type { CaseStatus, TimelineNode } from '../types/complaint';
import { cn } from '../utils/cn';
import { DeadlineChip } from './ui/DeadlineChip';

interface CaseTimelineProps {
  nodes: TimelineNode[];
  status?: CaseStatus;
  timeText?: string;
  timeUrgency?: 'normal' | 'near_due' | 'overdue' | 'completed';
}

function getFutureForecasts(status?: CaseStatus): string[] {
  if (!status || status === '已结案' || status === '已移送') return [];
  if (status === '调解中') {
    return ['双方签字确认调解协议', '结案归档与满意度评价'];
  }
  if (status === '处理中') {
    return ['调查核实与组织调解', '签字结案与回访评价'];
  }
  return ['2 个工作日内审查受理并分派', '调查调解与办结回访'];
}

// Spec §6.3 unified CaseTimeline with current highlight + dashed future node previews
export function CaseTimeline({
  nodes,
  status,
  timeText,
  timeUrgency = 'normal',
}: CaseTimelineProps) {
  if (nodes.length === 0) {
    return (
      <p className="py-4 text-center text-[14px] text-ink-2">暂无办理记录</p>
    );
  }

  const forecasts = getFutureForecasts(status);

  return (
    <div className="space-y-0">
      <ol className="relative ml-2 border-l-2 border-line pl-5">
        {nodes.map((node, index) => {
          const isLatest = index === 0;
          const isEnterprise = node.actorType === 'enterprise';

          return (
            <li key={node.id} className="relative pb-6 last:pb-2">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -left-[26px] top-1.5 h-3 w-3 rounded-full border-2 border-surface',
                  isLatest
                    ? 'bg-brand-600 ring-4 ring-brand-50'
                    : 'bg-line-strong',
                )}
              />

              <div className="flex flex-wrap items-center gap-2">
                <time className="font-num tabular-nums text-[12px] leading-5 text-ink-2">
                  {node.time}
                </time>
                {isEnterprise && (
                  <span className="inline-flex h-5 items-center rounded-xs border border-brand-200 bg-brand-50 px-1.5 text-[12px] font-semibold leading-none text-brand-600">
                    商
                  </span>
                )}
                <span className="text-[12px] leading-5 text-ink-2">
                  {node.actor}
                </span>
                {isLatest && timeText && (
                  <DeadlineChip text={timeText} urgency={timeUrgency} className="h-6" />
                )}
              </div>

              <h3
                className={cn(
                  'mt-1 text-[16px] leading-6',
                  isLatest ? 'font-semibold text-ink' : 'font-medium text-ink',
                )}
              >
                {node.title}
              </h3>

              <p className="mt-1 text-[15px] leading-[1.7] text-ink-2">
                {node.detail}
              </p>
            </li>
          );
        })}
      </ol>

      {forecasts.length > 0 && (
        <ol
          aria-label="后续办理预告"
          className="relative ml-2 border-l-2 border-dashed border-line-strong pl-5 pt-2"
        >
          {forecasts.map((step) => (
            <li key={step} className="relative pb-4 last:pb-0">
              <span
                aria-hidden="true"
                className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-line-strong bg-surface"
              />
              <div className="text-[12px] font-medium text-ink-3">接下来预计</div>
              <div className="text-[14px] leading-6 text-ink-3">{step}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
