import type { TimelineNode } from '../types/complaint';
import { cn } from '../utils/cn';

interface CaseTimelineProps {
  nodes: TimelineNode[];
}

export function CaseTimeline({ nodes }: CaseTimelineProps) {
  if (nodes.length === 0) {
    return (
      <p className="py-4 text-center text-[14px] text-[#5F6368]">
        暂无办理记录
      </p>
    );
  }

  return (
    <ol className="relative ml-2 border-l border-[#DADCE0] pl-5">
      {nodes.map((node, index) => {
        const isLatest = index === 0;
        const isEnterprise = node.actorType === 'enterprise';

        return (
          <li
            key={node.id}
            className={cn('relative pb-6 last:pb-1')}
          >
            {/* Node dot */}
            <span
              aria-hidden="true"
              className={cn(
                'absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white',
                isLatest ? 'bg-[#1A73E8] ring-2 ring-[#E8F0FE]' : 'bg-[#DADCE0]',
              )}
            />

            <div className="flex flex-wrap items-center gap-2">
              <time className="tabular-nums text-[12px] leading-5 text-[#5F6368]">
                {node.time}
              </time>
              {isEnterprise && (
                <span className="inline-flex items-center rounded bg-[#E8F0FE] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[#1A73E8]">
                  商
                </span>
              )}
              <span className="text-[12px] leading-5 text-[#5F6368]">
                {node.actor}
              </span>
            </div>

            <h3
              className={cn(
                'mt-1 text-[15px] leading-6',
                isLatest ? 'font-medium text-[#202124]' : 'font-normal text-[#202124]',
              )}
            >
              {node.title}
            </h3>

            <p className="mt-1 text-[14px] leading-6 text-[#5F6368]">
              {node.detail}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
