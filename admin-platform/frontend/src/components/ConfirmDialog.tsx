import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '../utils/cn';
import { Button } from './ui/Button';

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

// Spec §6.7: Irreversible operations require mandatory reason & danger-outline button (primary stays safe path)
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line-strong bg-surface p-6 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {danger && (
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-danger-line bg-danger-bg text-danger">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              )}
              <div>
                <Dialog.Title className="text-[16px] font-semibold text-ink">
                  {title}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[14px] text-ink-2 leading-relaxed">
                  {description}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close
              aria-label="关闭"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 hover:bg-subtle"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          {requireReason && (
            <div className="mt-4">
              <label className="block text-[14px] font-medium text-ink mb-1.5">
                操作理由 <span className="text-danger">*</span>
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder={reasonPlaceholder}
                className={cn(
                  'w-full rounded-sm border px-3 py-2 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-brand-600',
                  touched && isInvalid ? 'border-danger' : 'border-line-strong',
                )}
              />
              {touched && isInvalid && (
                <p className="mt-1 text-[12px] text-danger">请至少输入 4 个字的具体处理理由。</p>
              )}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-2">
            <Dialog.Close asChild>
              <Button variant="secondary" size="md">
                取消
              </Button>
            </Dialog.Close>
            <Button
              variant={danger ? 'danger-outline' : 'primary'}
              size="md"
              onClick={handleSubmit}
            >
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
