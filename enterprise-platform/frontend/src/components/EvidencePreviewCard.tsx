import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Eye, FileImage, FileText, Receipt, ShieldCheck, X } from 'lucide-react';
import type { EvidenceItem } from '../types/enterprise';
import { Button } from './ui/Button';
import { EvidenceIllustration, resolveArtworkKind } from './ui/CoastalArtwork';
import { DemoBadge } from './ui/DemoBanner';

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
  const artKind = resolveArtworkKind(`${item.category} ${item.title}`);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group w-full text-left bento-card bento-card-hover overflow-hidden flex flex-col"
      >
        {/* 4:3 Visual Preview Thumbnail */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle border-b border-line">
          <div className="h-full w-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]">
            <EvidenceIllustration kind={artKind} />
          </div>

          {/* Floating Frosted Category Pill */}
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-xs bg-surface/90 backdrop-blur-md border border-surface/80 shadow-xs px-2 py-0.5 text-[12px] font-medium text-ink">
            <Icon className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            <span>{item.category}</span>
          </span>

          {/* Hover Inspect Lens Pill */}
          <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-brand-900/85 backdrop-blur-md px-2.5 py-1 text-[12px] font-medium text-surface shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>核验原件</span>
          </span>
        </div>

        {/* Metadata Body */}
        <div className="p-3 flex-1 flex flex-col justify-between gap-2">
          <div>
            <div className="text-[14px] font-semibold text-ink truncate group-hover:text-brand-600 transition-colors duration-150">
              {item.title}
            </div>
            <p className="mt-1 text-[12px] text-ink-2 line-clamp-2 leading-[1.5]">
              {item.summary}
            </p>
          </div>

          <div className="pt-2 border-t border-line/80 flex items-center justify-between text-[12px] text-ink-3 font-mono-code tabular-nums">
            <span>{item.fileSize}</span>
            <span>{item.uploadedAt.slice(5, 16)}</span>
          </div>
        </div>
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[580px] -translate-x-1/2 -translate-y-1/2 bento-shell">
            <div className="bento-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-line bg-subtle/60">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12px] text-brand-700 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.category} · 涉诉举证链核验</span>
                  </div>
                  <Dialog.Title className="text-[16px] font-semibold text-ink truncate mt-0.5">
                    {item.title}
                  </Dialog.Title>
                </div>
                <Dialog.Close
                  aria-label="关闭预览"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 hover:bg-line"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Dialog.Close>
              </div>

              <div className="p-5 space-y-4 receipt-watermark">
                {/* Large Artwork Frame */}
                <div className="aspect-[16/10] w-full overflow-hidden rounded-md border border-line-strong shadow-xs">
                  <EvidenceIllustration kind={artKind} />
                </div>

                <div className="rounded-md inset-well p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-ink-2 font-mono-code tabular-nums">
                    <span>归档编号：{item.previewMeta.docNo}</span>
                    <DemoBadge label="演示模拟 · 已脱敏" />
                  </div>
                  <div className="text-[14px] font-semibold text-ink">
                    {item.previewMeta.highlight}
                  </div>
                  <ul className="space-y-1.5 pt-1 text-[14px] text-ink">
                    {item.previewMeta.detailLines.map((line, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between text-[12px] text-ink-2">
                  <span>存证来源：{item.previewMeta.issuer}</span>
                  <span className="font-num tabular-nums">
                    {item.fileSize} · {item.uploadedAt}
                  </span>
                </div>
              </div>

              <div className="flex justify-end px-5 py-3 border-t border-line bg-subtle/40">
                <Dialog.Close asChild>
                  <Button variant="primary" size="md">
                    完成凭证核验
                  </Button>
                </Dialog.Close>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
