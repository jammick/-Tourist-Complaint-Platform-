import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title = '未找到匹配的投诉案件',
  description = '请尝试更换关键词、案件编号或重置当前状态筛选条件。',
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F3F4] text-[#5F6368]">
        <SearchX className="h-5 w-5" />
      </div>
      <h3 className="text-[15px] font-medium text-[#202124]">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-[#5F6368]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-lg border border-[#DADCE0] bg-white px-4 py-1.5 text-[13px] font-medium text-[#1A73E8] hover:bg-[#F8F9FA] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
