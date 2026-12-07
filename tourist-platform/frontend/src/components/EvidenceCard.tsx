import { Camera, FileText, MessageSquare, Receipt, X } from 'lucide-react';
import type { EvidenceItem, EvidenceKind } from '../types/complaint';

const KIND_META: Record<
  EvidenceKind,
  { label: string; icon: typeof FileText; accentBg: string }
> = {
  order: { label: '订单截图', icon: FileText, accentBg: 'bg-[#E8F0FE]' },
  receipt: { label: '支付凭证', icon: Receipt, accentBg: 'bg-[#E6F4EA]' },
  photo: { label: '现场照片', icon: Camera, accentBg: 'bg-[#FEF7E0]' },
  chat: { label: '沟通记录', icon: MessageSquare, accentBg: 'bg-[#F1F3F4]' },
};

interface EvidenceCardProps {
  item: EvidenceItem;
  onRemove?: (id: string) => void;
}

export function EvidenceCard({ item, onRemove }: EvidenceCardProps) {
  const meta = KIND_META[item.kind];
  const Icon = meta.icon;

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-[#DADCE0] bg-white">
      {/* 4:3 offline visual preview */}
      <div
        className={`relative flex aspect-[4/3] flex-col justify-between p-3 ${meta.accentBg}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/90 px-2 py-0.5 text-[12px] font-medium text-[#202124]">
            <Icon className="h-3.5 w-3.5 text-[#1A73E8]" strokeWidth={2} />
            {meta.label}
          </span>
          <span className="tabular-nums text-[11px] text-[#5F6368]">
            {item.sizeLabel}
          </span>
        </div>

        {/* Clean stylized mock preview lines */}
        <div className="space-y-1.5 rounded-lg bg-white/85 p-2.5">
          <div className="h-2 w-3/4 rounded-full bg-[#DADCE0]" />
          <div className="h-2 w-1/2 rounded-full bg-[#E8EAED]" />
          <p className="line-clamp-2 pt-0.5 text-[11px] leading-4 text-[#5F6368]">
            {item.summary}
          </p>
        </div>

        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label={`移除证据：${item.title}`}
            className="absolute top-1.5 right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#5F6368] shadow-xs transition-colors hover:bg-[#FCE8E6] hover:text-[#C5221F]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Caption footer */}
      <div className="p-2.5">
        <p className="line-clamp-1 text-[13px] font-medium leading-5 text-[#202124]">
          {item.title}
        </p>
        <p className="tabular-nums mt-0.5 text-[12px] leading-4 text-[#5F6368]">
          {item.capturedAt}
        </p>
      </div>
    </div>
  );
}
