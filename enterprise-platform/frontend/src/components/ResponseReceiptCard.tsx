import { ArrowLeft, CheckCircle2, Copy, FileText, Paperclip } from 'lucide-react';
import { toast } from 'sonner';
import type { EnterpriseCase, EnterpriseResponseReceipt } from '../types/enterprise';
import { formatCurrency, getSettlementPlanLabel } from '../utils/format';

interface ResponseReceiptCardProps {
  caseData: EnterpriseCase;
  receipt: EnterpriseResponseReceipt;
  onBackToInbox: () => void;
}

export function ResponseReceiptCard({
  caseData,
  receipt,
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

  return (
    <section
      aria-label="企业答辩官方回执"
      className="rounded-2xl border border-[#DADCE0] bg-white overflow-hidden receipt-watermark"
    >
      {/* Top Confirmation Header */}
      <div className="px-5 py-4 bg-[#F0FDF4] border-b border-[#BBF7D0] flex items-start gap-3">
        <CheckCircle2 className="h-5 w-5 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-medium text-[#14532D]">
              正式答辩已提交并生成回执
            </h2>
            <span className="rounded border border-[#BBF7D0] bg-white px-2 py-0.5 text-[11px] text-[#15803D] shrink-0">
              演示样例 · 不构成法律意见
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[#166534]">
            贵单位的书面陈述与和解意见已同步至 {caseData.jurisdictionUnit}，承办人员将据此组织后续调解或审核。
          </p>
        </div>
      </div>

      {/* Receipt Metadata Grid */}
      <div className="p-5 space-y-5">
        <div className="rounded-xl border border-[#E8EAED] bg-[#F8F9FA] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
          <div>
            <div className="text-[12px] text-[#5F6368]">回执编号</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-medium text-[#202124] tabular-nums">{receipt.receiptNo}</span>
              <button
                type="button"
                onClick={handleCopyReceiptNo}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[#1A73E8] hover:bg-[#E8F0FE] cursor-pointer"
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>复制</span>
              </button>
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#5F6368]">提交时间</div>
            <div className="mt-0.5 font-medium text-[#202124] tabular-nums">
              {receipt.submittedAt}
            </div>
          </div>

          <div>
            <div className="text-[12px] text-[#5F6368]">应答主体</div>
            <div className="mt-0.5 font-medium text-[#202124]">{receipt.responderUnit}</div>
          </div>

          <div>
            <div className="text-[12px] text-[#5F6368]">和解方案与拟退赔金额</div>
            <div className="mt-0.5 font-medium text-[#202124] tabular-nums">
              {getSettlementPlanLabel(receipt.settlementPlan)}
              {receipt.settlementPlan !== 'reject' && (
                <span className="ml-1.5 text-[#15803D]">
                  {formatCurrency(receipt.proposedAmount)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Statement */}
        <div>
          <div className="text-[12px] font-medium text-[#5F6368]">已提交答辩说明</div>
          <div className="mt-1.5 rounded-xl border border-[#E8EAED] bg-white p-3.5 text-[13px] text-[#202124] leading-[1.65] whitespace-pre-wrap">
            {receipt.statement}
          </div>
        </div>

        {/* Attachments */}
        <div>
          <div className="text-[12px] font-medium text-[#5F6368]">
            随附佐证材料（{receipt.attachments.length} 份）
          </div>
          {receipt.attachments.length === 0 ? (
            <p className="mt-1.5 text-[13px] text-[#5F6368]">本次未附额外文件。</p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {receipt.attachments.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between rounded-lg border border-[#E8EAED] bg-[#F8F9FA] px-3 py-2 text-[13px]"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {file.mimeHint === 'pdf' ? (
                      <FileText className="h-4 w-4 text-[#1A73E8] shrink-0" aria-hidden="true" />
                    ) : (
                      <Paperclip className="h-4 w-4 text-[#5F6368] shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate text-[#202124]">{file.name}</span>
                  </span>
                  <span className="text-[12px] text-[#5F6368] tabular-nums shrink-0 ml-2">
                    {file.sizeLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Action */}
        <div className="pt-2 border-t border-[#E8EAED] flex items-center justify-between gap-3">
          <span className="text-[12px] text-[#5F6368]">
            工单列表状态已同步更新为“已回执”。
          </span>
          <button
            type="button"
            onClick={onBackToInbox}
            className="inline-flex items-center gap-1.5 h-[36px] rounded-full border border-[#DADCE0] bg-white px-4 text-[13px] font-medium text-[#202124] hover:bg-[#F1F3F4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>返回涉诉工单列表</span>
          </button>
        </div>
      </div>
    </section>
  );
}
