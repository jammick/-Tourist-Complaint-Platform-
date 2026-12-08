import { SearchX } from 'lucide-react';
import { Button } from './ui/Button';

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
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-subtle text-ink-2">
        <SearchX className="h-5 w-5" />
      </div>
      <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[14px] text-ink-2">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="md" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
