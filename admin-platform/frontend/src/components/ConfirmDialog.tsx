import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '../utils/cn';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  requireReason?: boolean;
  reasonPlaceholder?: string;
  onConfirm: (reason: string) => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  danger = false,
  requireReason = true,
  reasonPlaceholder = '请填写具体操作依据或处理理由（必填，将记入案件流转时间轴）',
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const isInvalid = requireReason && reason.trim().length < 4;

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setReason('');
      setTouched(false);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = () => {
    setTouched(true);
    if (isInvalid) return;
    onConfirm(reason.trim());
    setReason('');
    setTouched(false);
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#202124]/40 data-[state=open]:animate-in data-[state=closed]:animate-out" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#DADCE0] bg-white p-6 shadow-[0_8px_24px_rgba(32,33,36,0.2)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {danger && (
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCE8E6] text-[#C5221F]">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              )}
              <div>
                <Dialog.Title className="text-[16px] font-medium text-[#202124]">
                  {title}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[13px] text-[#5F6368] leading-relaxed">
                  {description}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close
              aria-label="关闭"
              className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4]"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          {requireReason && (
            <div className="mt-4">
              <label className="block text-[13px] font-medium text-[#202124] mb-1.5">
                操作理由 <span className="text-[#C5221F]">*</span>
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder={reasonPlaceholder}
                className={cn(
                  'w-full rounded-lg border px-3 py-2 text-[14px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]',
                  touched && isInvalid ? 'border-[#C5221F]' : 'border-[#DADCE0]'
                )}
              />
              {touched && isInvalid && (
                <p className="mt-1 text-[12px] text-[#C5221F]">请至少输入 4 个字的具体处理理由。</p>
              )}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-2">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-lg px-4 py-2 text-[13px] font-medium text-[#5F6368] hover:bg-[#F1F3F4] transition-colors"
              >
                取消
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={handleSubmit}
              className={cn(
                'rounded-lg px-4 py-2 text-[13px] font-medium text-white transition-colors',
                danger
                  ? 'bg-[#C5221F] hover:bg-[#A50E0E]'
                  : 'bg-[#1A73E8] hover:bg-[#1765CC]'
              )}
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
