import { type DragEvent, useRef, useState } from 'react';
import { FileText, Paperclip, Trash2, UploadCloud } from 'lucide-react';
import type { UploadedAttachment } from '../types/enterprise';
import { cn } from '../utils/cn';
import { formatFileSize, formatTimestamp } from '../utils/format';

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
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[13px] font-medium text-[#202124]">
          佐证材料上传（可选）
        </label>
        <div className="flex items-center gap-2">
          <span className="rounded border border-[#DADCE0] bg-[#F8F9FA] px-1.5 py-0.5 text-[11px] text-[#5F6368]">
            演示模拟
          </span>
          <button
            type="button"
            disabled={disabled || uploading.length > 0}
            onClick={handleQuickAddSample}
            className="text-[12px] font-medium text-[#1A73E8] hover:underline disabled:opacity-50 cursor-pointer"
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
          'rounded-xl border border-dashed px-4 py-5 text-center transition-colors cursor-pointer',
          dragging
            ? 'border-[#1A73E8] bg-[#E8F0FE]/60'
            : 'border-[#DADCE0] bg-[#F8F9FA] hover:border-[#1A73E8]/60 hover:bg-[#F1F3F4]/60',
          disabled && 'opacity-50 pointer-events-none',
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
        <UploadCloud className="mx-auto h-6 w-6 text-[#5F6368]" aria-hidden="true" />
        <p className="mt-1.5 text-[13px] text-[#202124]">
          拖拽文件到此处，或<span className="text-[#1A73E8] font-medium">点击选择文件</span>
        </p>
        <p className="mt-0.5 text-[12px] text-[#5F6368]">
          支持 PDF、JPG、PNG、DOCX（单次最多 3 份，离线本地模拟上传）
        </p>
      </div>

      {/* Uploading Progress Bars */}
      {uploading.length > 0 && (
        <div className="space-y-2">
          {uploading.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-[#E8EAED] bg-white px-3 py-2.5"
            >
              <div className="flex items-center justify-between text-[12px] text-[#3C4043]">
                <span className="truncate pr-2">{item.name}</span>
                <span className="tabular-nums text-[#1A73E8] font-medium">{item.progress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8EAED] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1A73E8] transition-all duration-100"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded List */}
      {attachments.length > 0 && (
        <ul className="space-y-1.5">
          {attachments.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#E8EAED] bg-white px-3 py-2 text-[13px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                {file.mimeHint === 'pdf' ? (
                  <FileText className="h-4 w-4 text-[#1A73E8] shrink-0" aria-hidden="true" />
                ) : (
                  <Paperclip className="h-4 w-4 text-[#5F6368] shrink-0" aria-hidden="true" />
                )}
                <span className="truncate text-[#202124]">{file.name}</span>
                <span className="text-[12px] text-[#5F6368] tabular-nums shrink-0">
                  ({file.sizeLabel})
                </span>
              </div>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(file.id)}
                  aria-label={`移除附件 ${file.name}`}
                  className="p-1 rounded-md text-[#5F6368] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
