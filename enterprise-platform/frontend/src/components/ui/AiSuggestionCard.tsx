import { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { AiAssist, SettlementPlan } from '../../types/enterprise';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/format';
import { Button } from './Button';

interface AiSuggestionCardProps {
  assist: AiAssist;
  claimAmount: number;
  readonly?: boolean;
  onAdopt: (plan: SettlementPlan, amount: number, draftReply: string) => void;
  onModify: (note: string) => void;
  onIgnore: () => void;
}

export function AiSuggestionCard({
  assist,
  claimAmount,
  readonly = false,
  onAdopt,
  onModify,
  onIgnore,
}: AiSuggestionCardProps) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(assist.modifiedNote ?? '');
  const [justConfirmed, setJustConfirmed] = useState(false);

  const isHigh = assist.confidenceLabel.includes('高');
  const isMid = assist.confidenceLabel.includes('中');
  const segmentsFilled = isHigh ? 3 : isMid ? 2 : 1;
  const levelWord = isHigh ? '高' : isMid ? '中' : '低';

  const triggerHighlight = () => {
    setJustConfirmed(true);
    window.setTimeout(() => setJustConfirmed(false), 260);
  };

  const suggestedAmount =
    assist.suggestedPlan === 'full_refund'
      ? claimAmount
      : Math.min(claimAmount, Math.max(1, assist.suggestedMinAmount || claimAmount));

  return (
    <div className="bento-shell">
      <section
        className={cn(
          'bento-card p-4 transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
          justConfirmed && 'ring-2 ring-ink/30',
        )}
      >
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-subtle border border-line text-ink">
              {assist.state === 'accepted' ? (
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 text-ink" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-ink truncate">
                {assist.state === 'accepted'
                  ? 'AI 协商参考 · 已采纳方案'
                  : assist.state === 'modified'
                    ? 'AI 协商参考 · 已备注调整'
                    : assist.state === 'ignored'
                      ? 'AI 协商参考 · 已人工忽略'
                      : 'AI 协商参考 · 需人工确认'}
              </h2>
            </div>
          </div>

          <div
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface border border-line px-2.5 py-0.5"
            title={`参考匹配度：${levelWord}`}
          >
            <span className="text-[12px] font-medium text-ink">匹配度 {levelWord}</span>
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
              {[1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={cn(
                    'h-1.5 w-2.5 rounded-xs',
                    idx <= segmentsFilled ? 'bg-ink' : 'bg-line',
                  )}
                />
              ))}
            </span>
          </div>
        </div>

        <div className="mt-3 space-y-2.5 text-[14px]">
          <div className="grid grid-cols-2 gap-2 rounded-md inset-well p-2.5">
            <div>
              <div className="text-[12px] text-ink-2">推荐退赔策略</div>
              <div className="mt-0.5 font-semibold text-ink">
                {assist.suggestedPlan === 'full_refund' ? '全额退赔' : '部分退赔'}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-ink-2">参考退赔区间</div>
              <div className="mt-0.5 font-semibold text-ink font-num tabular-nums">
                {formatCurrency(assist.suggestedMinAmount)} ~ {formatCurrency(assist.suggestedMaxAmount)}
              </div>
            </div>
          </div>

          <ul className="space-y-1.5 pt-0.5 text-[13.5px] text-ink">
            {assist.summaryPoints.map((pt, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" aria-hidden="true" />
                <span className="leading-relaxed">{pt}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-md inset-well p-3">
            <div className="text-[12px] text-ink-2 mb-1">推荐沟通回复话术（可采纳后微调）</div>
            <p className="text-[13px] text-ink leading-relaxed">{assist.draftReply}</p>
          </div>

          {assist.modifiedNote && (
            <div className="rounded-md border border-line bg-surface px-3 py-2 text-[13px] text-ink">
              <span className="font-medium text-ink-2">人工备注：</span>
              {assist.modifiedNote}
            </div>
          )}

          {editing && !readonly && (
            <div className="space-y-2 pt-1">
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="填写对 AI 参考方案的调整备注..."
                className="w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-[13px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-ink"
              />
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                  取消
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onModify(note.trim() || '客服结合实际场景微调协商金额与话术');
                    setEditing(false);
                    triggerHighlight();
                  }}
                >
                  保存备注
                </Button>
              </div>
            </div>
          )}

          {!readonly && !editing && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onAdopt(assist.suggestedPlan, suggestedAmount, assist.draftReply);
                  triggerHighlight();
                }}
              >
                采纳并填入方案
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                修改备注
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onIgnore();
                  triggerHighlight();
                }}
              >
                忽略
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
