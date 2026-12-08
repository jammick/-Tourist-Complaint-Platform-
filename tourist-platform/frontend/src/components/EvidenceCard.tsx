import { Camera, FileText, MessageSquare, Receipt, X } from 'lucide-react';
import type { EvidenceItem, EvidenceKind } from '../types/complaint';
import { EvidenceIllustration, type VisualArtworkKind } from './ui/CoastalArtwork';

const KIND_META: Record<
  EvidenceKind,
  { label: string; icon: typeof FileText; art: VisualArtworkKind }
> = {
  order: { label: '订单', icon: FileText, art: 'order' },
  receipt: { label: '票据', icon: Receipt, art: 'receipt' },
  photo: { label: '实拍', icon: Camera, art: 'photo' },
  chat: { label: '记录', icon: MessageSquare, art: 'chat' },
};

interface EvidenceCardProps {
  item: EvidenceItem;
  onRemove?: (id: string) => void;
  compact?: boolean;
}

export function EvidenceCard({ item, onRemove }: EvidenceCardProps) {
  const meta = KIND_META[item.kind];
  const Icon = meta.icon;

  return (
    <div className="group relative flex flex-col overflow-hidden bento-card">
      {/* 4:3 offline rich vector preview */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle border-b border-line">
        <div className="h-full w-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]">
          <EvidenceIllustration kind={meta.art} />
        </div>

        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-xs bg-surface/92 backdrop-blur-md border border-surface/80 shadow-xs px-1.5 py-0.5 text-[12px] font-medium text-ink">
          <Icon className="h-3 w-3 text-brand-600" strokeWidth={2} aria-hidden="true" />
          <span>{meta.label}</span>
        </span>

        {/* 44x44 accessible hit area for remove action */}
        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label={`移除证据：${item.title}`}
            className="absolute -top-0.5 -right-0.5 inline-flex h-11 w-11 items-start justify-end p-1.5 text-ink-2 transition-colors duration-[140ms] hover:text-danger"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface/95 shadow-sm">
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
          </button>
        )}
      </div>

      {/* Caption footer */}
      <div className="p-2.5">
        <p className="line-clamp-1 text-[13.5px] font-semibold leading-5 text-ink">
          {item.title}
        </p>
        <p className="font-mono-code tabular-nums mt-0.5 text-[12px] leading-4 text-ink-2">
          {item.sizeLabel}
        </p>
      </div>
    </div>
  );
}
