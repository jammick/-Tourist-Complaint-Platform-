import { CheckCircle2, Copy, Download, FileText, Paperclip, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import type { EnterpriseCase, EnterpriseResponseReceipt } from '../types/enterprise';
import { formatCurrency, getSettlementPlanLabel } from '../utils/format';
import { Button } from './ui/Button';

interface ResponseReceiptCardProps {
  caseData: EnterpriseCase;
  receipt: EnterpriseResponseReceipt;
  onEditRevision?: () => void;
  onDownloadPdf?: () => void;
  onBackToInbox: () => void;
}

export function ResponseReceiptCard({
  caseData,
  receipt,
  onEditRevision,
  onDownloadPdf,
  onBackToInbox,
}: ResponseReceiptCardProps) {
  const handleCopyReceiptNo = async () => {
    try {
      await navigator.clipboard.writeText(receipt.receiptNo);
      toast.success(`已复制回执编号：${receipt.receiptNo}`);
    } catch {
      toast.info(`回执编号：${receipt.receiptNo}`);
    }
  };

  const canRevise = caseData.status === '协商中' && !caseData.settlementDoc?.touristSigned;

  return (
    <div className="bento-shell">
      <section
        aria-label="企业协商电子回执"
        className="bento-card overflow-hidden receipt-watermark"
      >
        <div className="hero-coastal-dark px-5 py-4 flex items-start gap-3">
          <div className="hero-grid-overlay absolute inset-0" />
          <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-md glass-pill-dark text-teal-line">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="relative z-10 min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-surface">
                企业协商回执已同步（第 {receipt.revisionNo ?? 1} 轮）
              </h2>
              <span className="rounded-full glass-pill-dark px-2.5 py-0.5 text-[12px] text-brand-100 shrink-0">
                演示样例 · 双方直连协商
              </span>
            </div>
            <p className="mt-1 text-[13px] text-brand-100/90">
              {caseData.status === '已和解'
                ? '游客已在线完成电子签署，双方就本案达成正式和解。'
                : caseData.status === '未达成'
                  ? '本次协商已结束并归档为未达成状态。'
                  : '书面方案与电子协商协议已推送至游客端，等待消费者确认签字。'}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-md inset-well p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[14px]">
            <div>
              <div className="text-[12px] text-ink-2">电子回执编号</div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="font-mono-code font-semibold text-brand-700 tabular-nums">
                  {receipt.receiptNo}
                </span>
                <button
                  type="button"
                  onClick={handleCopyReceiptNo}
                  className="inline-flex items-center gap-1 rounded-xs border border-brand-200 bg-surface px-2 py-0.5 text-[12px] font-medium text-brand-600 shadow-2xs hover:bg-brand-50"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>复制</span>
                </button>
              </div>
            </div>

            <div>
              <div className="text-[12px] text-ink-2">最近提交时间</div>
              <div className="mt-0.5 font-medium text-ink font-num tabular-nums">
                {receipt.submittedAt}
              </div>
            </div>

            <div>
              <div className="text-[12px] text-ink-2">处理经营主体</div>
              <div className="mt-0.5 font-medium text-ink">{receipt.responderUnit}</div>
            </div>

            <div>
              <div className="text-[12px] text-ink-2">拟定方案与金额</div>
              <div className="mt-0.5 font-medium text-ink font-num tabular-nums">
                {getSettlementPlanLabel(receipt.settlementPlan)}
                {receipt.settlementPlan !== 'reject' && (
                  <span className="ml-1.5 font-semibold text-success">
                    {formatCurrency(receipt.proposedAmount)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
              <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <span>企业回应与方案说明</span>
            </div>
            <div className="mt-1.5 rounded-md border border-line bg-surface p-3.5 text-[14px] text-ink leading-[1.7] whitespace-pre-wrap shadow-2xs">
              {receipt.statement}
            </div>
          </div>

          <div>
            <div className="text-[13px] font-semibold text-ink-2">
              随附佐证材料（<span className="font-num tabular-nums">{receipt.attachments.length}</span> 份）
            </div>
            {receipt.attachments.length === 0 ? (
              <p className="mt-1.5 text-[13px] text-ink-2">本次未附额外文件。</p>
            ) : (
              <ul className="mt-1.5 space-y-1.5">
                {receipt.attachments.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between rounded-sm inset-well px-3 py-2 text-[13px]"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Paperclip className="h-3.5 w-3.5 text-ink-2 shrink-0" aria-hidden="true" />
                      <span className="truncate font-medium text-ink">{file.name}</span>
                    </span>
                    <span className="font-num tabular-nums text-[12px] text-ink-2 shrink-0 ml-2">
                      {file.sizeLabel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] text-ink-2">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{caseData.settlementDoc ? `协议号：${caseData.settlementDoc.docNo}` : '商家自主协商留痕'}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {caseData.settlementDoc && onDownloadPdf && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onDownloadPdf}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  协议 PDF
                </Button>
              )}
              {canRevise && onEditRevision && (
                <Button variant="secondary" size="sm" onClick={onEditRevision}>
                  调整协商方案
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={onBackToInbox}>
                返回工单台账
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
