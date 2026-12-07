import { useState } from 'react';
import { Eye, FileImage, FileText, Receipt, X } from 'lucide-react';
import type { EvidenceItem } from '../types/enterprise';

interface EvidencePreviewCardProps {
  item: EvidenceItem;
}

function getCategoryIcon(category: EvidenceItem['category']) {
  switch (category) {
    case '现场照片':
      return FileImage;
    case '支付账单':
      return Receipt;
    default:
      return FileText;
  }
}

export function EvidencePreviewCard({ item }: EvidencePreviewCardProps) {
  const [open, setOpen] = useState(false);
  const Icon = getCategoryIcon(item.category);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group w-full text-left rounded-xl border border-[#E8EAED] bg-white p-3.5 hover:border-[#1A73E8]/50 hover:bg-[#F8F9FA] transition-colors cursor-pointer"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
            <Icon className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#202124] truncate group-hover:text-[#1A73E8] transition-colors">
                {item.title}
              </span>
              <span className="inline-flex items-center gap-1 text-[12px] text-[#1A73E8] shrink-0">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>核验</span>
              </span>
            </div>
            <p className="mt-1 text-[12px] text-[#5F6368] line-clamp-2 leading-[1.5]">
              {item.summary}
            </p>
            <div className="mt-2 flex items-center gap-2.5 text-[11px] text-[#5F6368] tabular-nums">
              <span className="rounded bg-[#F1F3F4] px-1.5 py-0.5 text-[#3C4043]">
                {item.category}
              </span>
              <span>{item.fileSize}</span>
              <span>上传于 {item.uploadedAt}</span>
            </div>
          </div>
        </div>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`ev-dialog-${item.id}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[540px] rounded-2xl border border-[#E8EAED] bg-white shadow-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8EAED] bg-[#F8F9FA]">
              <div className="min-w-0">
                <div className="text-[12px] text-[#5F6368]">{item.category} · 举证材料核验</div>
                <h3
                  id={`ev-dialog-${item.id}`}
                  className="text-[15px] font-medium text-[#202124] truncate mt-0.5"
                >
                  {item.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="关闭预览"
                className="p-1.5 rounded-full text-[#5F6368] hover:bg-[#E8EAED] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4 receipt-watermark">
              <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[12px] text-[#5F6368] tabular-nums">
                  <span>归档编号：{item.previewMeta.docNo}</span>
                  <span className="rounded border border-[#DADCE0] bg-white px-2 py-0.5 text-[11px] text-[#5F6368]">
                    演示模拟 · 已脱敏
                  </span>
                </div>
                <div className="text-[14px] font-medium text-[#202124]">
                  {item.previewMeta.highlight}
                </div>
                <ul className="space-y-1.5 pt-1 text-[13px] text-[#3C4043]">
                  {item.previewMeta.detailLines.map((line, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#5F6368]"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between text-[12px] text-[#5F6368]">
                <span>来源：{item.previewMeta.issuer}</span>
                <span className="tabular-nums">
                  {item.fileSize} · {item.uploadedAt}
                </span>
              </div>
            </div>

            <div className="flex justify-end px-5 py-3 border-t border-[#E8EAED] bg-[#F8F9FA]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-[36px] rounded-full bg-[#1A73E8] px-5 text-[13px] font-medium text-white hover:bg-[#1557B0] transition-colors cursor-pointer"
              >
                完成核验
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
