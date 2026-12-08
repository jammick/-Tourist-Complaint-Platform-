import { useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../utils/cn';

interface MaskedTextProps {
  masked: string;
  plain: string;
  label?: string;
  className?: string;
}

// Spec §6.6 sensitive field masking with audit toast on reveal
export function MaskedText({ masked, plain, label = '查看明文', className }: MaskedTextProps) {
  const [revealed, setRevealed] = useState(false);

  const handleToggle = () => {
    const next = !revealed;
    setRevealed(next);
    if (next) {
      toast.info('已显示完整敏感信息，查看行为将被记录（审计）');
    }
  };

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="font-mono-code tabular-nums text-[14px] text-ink">
        {revealed ? plain : masked}
      </span>
      <Tooltip.Provider delayDuration={200}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <button
              type="button"
              onClick={handleToggle}
              aria-label={revealed ? '隐藏明文' : label}
              aria-pressed={revealed}
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-brand-600 transition-colors duration-[140ms] hover:bg-brand-50"
            >
              {revealed ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              sideOffset={4}
              className="z-50 rounded-sm border border-line-strong bg-ink px-2.5 py-1 text-[12px] text-surface shadow-md"
            >
              {revealed ? '隐藏敏感明文' : '查看明文（将记录审计日志）'}
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
    </span>
  );
}
