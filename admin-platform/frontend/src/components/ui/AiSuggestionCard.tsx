import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, CheckCircle2, Sparkles, X } from 'lucide-react';
import type { AssistRecommendation, District, LawReference } from '../../types/case';
import { cn } from '../../utils/cn';
import { Button } from './Button';

// AI-01 / Spec §6.1: AI suggestion card with mandatory human confirmation, confidence bar, source chips, and fallback/edit controls
interface AiSuggestionCardProps {
  assist: AssistRecommendation;
  actorName: string;
  confirmedTime?: string;
  readonly?: boolean;
  onAccept: (suggestedDistrict: District) => void;
  onModify: (note: string) => void;
  onIgnore: () => void;
}

export function AiSuggestionCard({
  assist,
  actorName,
  confirmedTime,
  readonly = false,
  onAccept,
  onModify,
  onIgnore,
}: AiSuggestionCardProps) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(assist.modifiedNote ?? '');
  const [activeLaw, setActiveLaw] = useState<LawReference | null>(null);
  const [justConfirmed, setJustConfirmed] = useState(false);

  const isHigh = assist.confidenceLabel.includes('高');
  const isMid = assist.confidenceLabel.includes('中');
  const segmentsFilled = isHigh ? 3 : isMid ? 2 : 1;
  const levelWord = isHigh ? '高' : isMid ? '中' : '低';

  const triggerHighlight = () => {
    setJustConfirmed(true);
    window.setTimeout(() => setJustConfirmed(false), 260);
  };

  const nowTime =
    confirmedTime ||
    new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <>
      <div className="bento-shell bg-gradient-to-b from-brand-100/80 to-brand-50/90 border-brand-200">
        <section
          className={cn(
            'bento-card border-brand-200/90 bg-gradient-to-b from-brand-50/90 via-surface to-brand-50/45 p-4 transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
            justConfirmed && 'ring-2 ring-brand-600/35',
          )}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-brand-200/80">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-brand-600/10 border border-brand-200 text-brand-600">
                {assist.state === 'accepted' ? (
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4 text-brand-600" aria-hidden="true" />
                )}
              </span>
              <h2 className="text-[14px] font-semibold text-ink truncate">
                {assist.state === 'accepted'
                  ? `已由 ${actorName} 确认 · ${nowTime}`
                  : assist.state === 'modified'
                    ? `已由 ${actorName} 修订 · ${nowTime}`
                    : assist.state === 'ignored'
                      ? 'AI 建议 · 已人工忽略'
                      : 'AI 建议 · 需人工确认'}
              </h2>
            </div>

            {/* Confidence indicator: text + 3-segment bar */}
            <div
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-surface border border-brand-200 px-2.5 py-0.5 shadow-2xs"
              title={`系统匹配置信度：${levelWord}`}
            >
              <span className="text-[12px] font-medium text-brand-700">置信度 {levelWord}</span>
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={cn(
                      'h-1.5 w-2.5 rounded-xs',
                      idx <= segmentsFilled ? 'bg-brand-600' : 'bg-brand-200',
                    )}
                  />
                ))}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="mt-3 space-y-2.5 text-[14px]">
            <div className="grid grid-cols-2 gap-2 rounded-md inset-well p-2.5">
              <div>
                <div className="text-[12px] text-ink-2">建议管辖地</div>
                <div className="mt-0.5 font-semibold text-brand-700">{assist.suggestedDistrict}</div>
              </div>
              <div>
                <div className="text-[12px] text-ink-2">识别分类</div>
                <div className="mt-0.5 font-semibold text-ink">{assist.categoryTag}</div>
              </div>
            </div>

            <p className="text-[13px] text-ink-2 leading-relaxed">{assist.jurisdictionBasis}</p>

            <ul className="space-y-1.5 pt-0.5 text-[13.5px] text-ink">
              {assist.summaryPoints.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
                  <span className="leading-relaxed">{pt}</span>
                </li>
              ))}
            </ul>

            {/* Clickable Law Source Chips */}
            <div className="pt-2.5 border-t border-brand-200/75">
              <div className="text-[12px] text-ink-2 mb-1.5">依据来源（点击调阅法条原文）</div>
              <div className="flex flex-wrap gap-1.5">
                {assist.lawRefs.map((law) => (
                  <button
                    key={law.code}
                    type="button"
                    onClick={() => setActiveLaw(law)}
                    className="inline-flex items-center gap-1 rounded-xs border border-brand-200 bg-surface shadow-2xs px-2 py-1 text-left text-[12px] font-medium text-brand-600 transition-colors duration-[140ms] hover:bg-brand-50 hover:border-brand-400"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{law.code}</span>
                  </button>
                ))}
              </div>
            </div>

            {assist.modifiedNote && (
              <div className="rounded-md border border-brand-200 bg-surface px-3 py-2 text-[13px] text-ink shadow-2xs">
                <span className="font-semibold text-brand-700">人工修订备注：</span>
                {assist.modifiedNote}
              </div>
            )}

            {/* Actions */}
            {editing ? (
              <div className="pt-2 space-y-2 border-t border-brand-200/80">
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="输入人工修订后的管辖或研判意见..."
                  className="w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
                <div className="flex items-center justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                    取消
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (!note.trim()) return;
                      onModify(note.trim());
                      setEditing(false);
                      triggerHighlight();
                    }}
                  >
                    保存修订
                  </Button>
                </div>
              </div>
            ) : (
              <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-brand-200/80">
                <span className="text-[12px] text-ink-2">
                  {assist.state === 'pending' && '等待人工确认'}
                  {assist.state === 'accepted' && '已采纳并写入时间线'}
                  {assist.state === 'modified' && '已人工修订并写入时间线'}
                  {assist.state === 'ignored' && '按人工核查独立办理'}
                </span>
                {!readonly && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        onAccept(assist.suggestedDistrict);
                        triggerHighlight();
                      }}
                    >
                      采纳
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setNote(assist.modifiedNote ?? '');
                        setEditing(true);
                      }}
                    >
                      修改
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
            )}
          </div>
        </section>
      </div>

      {/* Law Reference Modal */}
      <Dialog.Root open={Boolean(activeLaw)} onOpenChange={(open) => !open && setActiveLaw(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[520px] -translate-x-1/2 -translate-y-1/2 bento-shell">
            <div className="bento-card p-5">
              {activeLaw && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Dialog.Title className="text-[16px] font-semibold text-ink">
                        {activeLaw.code} · {activeLaw.article}
                      </Dialog.Title>
                      <Dialog.Description className="mt-0.5 text-[13px] text-ink-2">
                        {activeLaw.title}
                      </Dialog.Description>
                    </div>
                    <Dialog.Close
                      aria-label="关闭法条预览"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 hover:bg-subtle"
                    >
                      <X className="h-4 w-4" />
                    </Dialog.Close>
                  </div>

                  <blockquote className="mt-4 rounded-md inset-well border-l-[3px] border-l-brand-600 p-3.5 text-[14px] text-ink leading-relaxed">
                    {activeLaw.summary}
                  </blockquote>

                  <div className="mt-4 flex items-center justify-between text-[12px] text-ink-2">
                    <span>演示模拟法规库 · 仅供辅助研判参考</span>
                    <Dialog.Close asChild>
                      <Button variant="secondary" size="sm">
                        关闭
                      </Button>
                    </Dialog.Close>
                  </div>
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
