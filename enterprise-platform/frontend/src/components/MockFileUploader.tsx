import { type DragEvent, useRef, useState } from 'react';
import { FileText, Paperclip, Trash2, UploadCloud } from 'lucide-react';
import type { UploadedAttachment } from '../types/enterprise';
import { cn } from '../utils/cn';
import { formatFileSize, formatTimestamp } from '../utils/format';
import { DemoBadge } from './ui/DemoBanner';

interface MockFileUploaderProps {
  attachments: UploadedAttachment[];
  onChange: (next: UploadedAttachment[]) => void;
  disabled?: boolean;
}

interface UploadingItem {
  id: string;
  name: string;
  progress: number;
}

const SAMPLE_MOCK_FILES = [
  { name: '酒店PMS排房与沟通记录核查单.pdf', sizeBytes: 342_180, mimeHint: 'pdf' as const },
  { name: '财务差价原路退回说明盖章件.png', sizeBytes: 518_400, mimeHint: 'image' as const },
];

export function MockFileUploader({
  attachments,
  onChange,
  disabled = false,
}: MockFileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<UploadingItem[]>([]);

  const simulateUpload = (
    name: string,
    sizeBytes: number,
    mimeHint: UploadedAttachment['mimeHint'],
  ) => {
    const id = `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setUploading((prev) => [...prev, { id, name, progress: 18 }]);

    let current = 18;
    const timer = window.setInterval(() => {
      current += 28;
      if (current >= 100) {
        window.clearInterval(timer);
        setUploading((prev) => prev.filter((u) => u.id !== id));
        const nextItem: UploadedAttachment = {
          id,
          name,
          sizeLabel: formatFileSize(sizeBytes),
          uploadedAt: formatTimestamp(new Date()).slice(0, 16),
          mimeHint,
        };
        onChange([...attachments, nextItem]);
      } else {
        setUploading((prev) =>
          prev.map((u) => (u.id === id ? { ...u, progress: Math.min(current, 95) } : u)),
        );
      }
    }, 110);
  };

  const handleFileList = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    Array.from(files)
      .slice(0, 3)
      .forEach((file) => {
        const lower = file.name.toLowerCase();
        const mimeHint: UploadedAttachment['mimeHint'] = lower.endsWith('.pdf')
          ? 'pdf'
          : lower.match(/\.(png|jpg|jpeg|webp)$/)
            ? 'image'
            : 'document';
        simulateUpload(file.name, file.size || 245_760, mimeHint);
      });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    handleFileList(e.dataTransfer.files);
  };

  const handleQuickAddSample = () => {
    if (disabled) return;
    const nextSample = SAMPLE_MOCK_FILES[attachments.length % SAMPLE_MOCK_FILES.length];
    if (!nextSample) return;
    simulateUpload(nextSample.name, nextSample.sizeBytes, nextSample.mimeHint);
  };

  const handleRemove = (id: string) => {
    onChange(attachments.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[13px] font-semibold text-ink">
          佐证材料上传（可选）
        </label>
        <div className="flex items-center gap-2">
          <DemoBadge />
          <button
            type="button"
            disabled={disabled || uploading.length > 0}
            onClick={handleQuickAddSample}
            className="text-[12px] font-semibold text-brand-600 hover:text-brand-700 hover:underline disabled:opacity-45"
          >
            + 填入示例材料
          </button>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          'rounded-md border border-dashed px-3 py-2 flex items-center justify-center gap-2.5 transition-[border-color,background-color] duration-[150ms] cursor-pointer dot-matrix-well',
          dragging
            ? 'border-brand-600 bg-brand-50'
            : 'border-line-strong hover:border-brand-500',
          disabled && 'opacity-45 pointer-events-none',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
          className="hidden"
          onChange={(e) => {
            handleFileList(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-surface border border-line shadow-2xs text-brand-600">
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="text-left">
          <p className="text-[13px] text-ink leading-tight">
            拖拽文件到此处，或<span className="text-brand-600 font-semibold">点击选择文件</span>
          </p>
          <p className="text-[12px] text-ink-2 leading-tight mt-0.5">
            支持 PDF、JPG、PNG、DOCX（离线模拟）
          </p>
        </div>
      </div>

      {uploading.length > 0 && (
        <div className="space-y-1.5">
          {uploading.map((item) => (
            <div
              key={item.id}
              className="rounded-sm border border-line bg-surface px-3 py-1.5"
            >
              <div className="flex items-center justify-between text-[12px] text-ink">
                <span className="truncate pr-2">{item.name}</span>
                <span className="font-num tabular-nums text-brand-600 font-medium">
                  {item.progress}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-line overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-600 transition-[width] duration-100"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {attachments.length > 0 && (
        <ul className="space-y-1.5">
          {attachments.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between gap-2 rounded-sm border border-line bg-surface px-3 py-1.5 text-[13px] shadow-2xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                {file.mimeHint === 'pdf' ? (
                  <FileText className="h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
                ) : (
                  <Paperclip className="h-4 w-4 text-ink-2 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate text-ink font-medium">{file.name}</span>
                <span className="text-[12px] text-ink-2 font-num tabular-nums shrink-0">
                  {file.sizeLabel}
                </span>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleRemove(file.id)}
                aria-label={`移除附件 ${file.name}`}
                className="p-1 rounded-xs text-ink-2 hover:text-danger hover:bg-danger-bg transition-colors duration-[140ms]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
