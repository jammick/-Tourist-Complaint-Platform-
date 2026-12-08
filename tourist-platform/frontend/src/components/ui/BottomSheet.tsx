import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, Sparkles, X } from 'lucide-react';
import { cn } from '../../utils/cn';

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}

// Radix Dialog + motion BottomSheet (replaces unmaintained Vaul)
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: BottomSheetProps) {
  const prefersReduced = useReducedMotion();

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
                className="fixed inset-0 z-50 bg-ink/40"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { y: '100%' }}
                animate={prefersReduced ? { opacity: 1 } : { y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { y: '100%' }}
                transition={{ duration: prefersReduced ? 0.01 : 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-[480px] flex-col rounded-t-xl border-t border-line bg-surface shadow-lg outline-none"
              >
                <div className="flex shrink-0 flex-col items-center pt-2.5 pb-2">
                  <div className="h-1 w-10 rounded-full bg-line-strong" aria-hidden="true" />
                </div>
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 pb-3">
                  <div className="min-w-0">
                    <Dialog.Title className="text-[17px] font-semibold text-ink">
                      {title}
                    </Dialog.Title>
                    {description && (
                      <Dialog.Description className="mt-0.5 text-[13px] text-ink-2">
                        {description}
                      </Dialog.Description>
                    )}
                  </div>
                  <Dialog.Close
                    aria-label="关闭抽屉"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-subtle"
                  >
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>
                <div className="flex-1 overflow-y-auto px-4 py-3 pb-safe">
                  {children}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

interface ActionSheetSelectProps<T extends string> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  options: readonly { value: T; label: string; hint?: string }[];
  value: T;
  onSelect: (value: T) => void;
}

export function ActionSheetSelect<T extends string>({
  open,
  onOpenChange,
  title,
  options,
  value,
  onSelect,
}: ActionSheetSelectProps<T>) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title}>
      <div className="divide-y divide-line">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onSelect(opt.value);
                onOpenChange(false);
              }}
              className={cn(
                'flex min-h-[48px] w-full items-center justify-between gap-3 px-2 py-2.5 text-left transition-colors duration-[140ms]',
                active ? 'text-brand-600 font-semibold' : 'text-ink hover:bg-canvas',
              )}
            >
              <div className="min-w-0">
                <div className="text-[16px] leading-snug">{opt.label}</div>
                {opt.hint && (
                  <div className="mt-0.5 text-[13px] font-normal text-ink-2">{opt.hint}</div>
                )}
              </div>
              {active && <Check className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

export function AiFilledTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1 rounded-xs border border-brand-200 bg-brand-50 px-1.5 text-[12px] font-medium text-brand-600 whitespace-nowrap',
        className,
      )}
    >
      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>AI 带入</span>
    </span>
  );
}
