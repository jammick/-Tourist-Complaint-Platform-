import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  FileWarning,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { EvidencePreviewCard } from '../components/EvidencePreviewCard';
import { MockFileUploader } from '../components/MockFileUploader';
import { ResponseReceiptCard } from '../components/ResponseReceiptCard';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import { fetchCaseByToken } from '../services/enterpriseService';
import { useEnterpriseStore } from '../store/useEnterpriseStore';
import type {
  EnterpriseCase,
  SettlementPlan,
  UploadedAttachment,
} from '../types/enterprise';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';

const SETTLEMENT_OPTIONS: Array<{ value: SettlementPlan; label: string }> = [
  { value: 'full_refund', label: '全额退赔' },
  { value: 'partial_refund', label: '部分退赔' },
  { value: 'reject', label: '不同意' },
];

export function CaseResponsePage() {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { cases, submitResponse } = useEnterpriseStore();

  const [caseData, setCaseData] = useState<EnterpriseCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Formal Response Form State
  const [statement, setStatement] = useState('');
  const [statementTouched, setStatementTouched] = useState(false);
  const [settlementPlan, setSettlementPlan] = useState<SettlementPlan>('full_refund');
  const [amountInput, setAmountInput] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [confirmedTruthful, setConfirmedTruthful] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    // Reset form state when switching tokens
    setStatement('');
    setStatementTouched(false);
    setSettlementPlan('full_refund');
    setAmountTouched(false);
    setAttachments([]);
    setConfirmedTruthful(false);
    setSubmitAttempted(false);

    const fromStore = cases.find(
      (item) => item.token === token || `demo-${item.id}` === token,
    );

    if (fromStore) {
      setCaseData(fromStore);
      setAmountInput(fromStore.claimAmount.toFixed(2));
      setLoading(false);
      return;
    }

    fetchCaseByToken(token)
      .then((found) => {
        if (!active) return;
        if (!found) {
          setCaseData(null);
          setNotFound(true);
        } else {
          setCaseData(found);
          setAmountInput(found.claimAmount.toFixed(2));
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setCaseData(null);
        setNotFound(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, cases]);

  const handlePlanChange = (nextPlan: SettlementPlan) => {
    setSettlementPlan(nextPlan);
    if (!caseData) return;
    if (nextPlan === 'full_refund') {
      setAmountInput(caseData.claimAmount.toFixed(2));
    } else if (nextPlan === 'partial_refund') {
      const half = Math.round(caseData.claimAmount * 0.5);
      setAmountInput(half.toFixed(2));
    } else {
      setAmountInput('0.00');
    }
  };

  // Gentle validation computed on blur or submit attempt
  const trimmedStatement = statement.trim();
  const statementError =
    statementTouched || submitAttempted
      ? trimmedStatement.length === 0
        ? '请填写书面答辩说明，便于承办单位核实情况。'
        : trimmedStatement.length < 15
          ? `答辩说明需不少于 15 字（当前 ${trimmedStatement.length} 字）。`
          : null
      : null;

  const parsedAmount = Number(amountInput);
  const amountError =
    settlementPlan === 'partial_refund' && (amountTouched || submitAttempted)
      ? !amountInput.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0
        ? '请输入大于 0 的拟退赔金额。'
        : caseData && parsedAmount > caseData.claimAmount
          ? `部分退赔金额不应高于游客诉求金额 ${formatCurrency(caseData.claimAmount)}。`
          : null
      : null;

  const truthfulError =
    submitAttempted && !confirmedTruthful
      ? '提交前请勾选确认所陈述内容及佐证材料真实有效。'
      : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setStatementTouched(true);
    setAmountTouched(true);

    if (!caseData) return;
    if (trimmedStatement.length < 15) return;
    if (
      settlementPlan === 'partial_refund' &&
      (Number.isNaN(parsedAmount) || parsedAmount <= 0 || parsedAmount > caseData.claimAmount)
    ) {
      return;
    }
    if (!confirmedTruthful) return;

    const finalAmount =
      settlementPlan === 'full_refund'
        ? caseData.claimAmount
        : settlementPlan === 'partial_refund'
          ? Number(parsedAmount.toFixed(2))
          : 0;

    setSubmitting(true);
    try {
      const updated = await submitResponse(token, {
        statement: trimmedStatement,
        settlementPlan,
        proposedAmount: finalAmount,
        attachments,
        confirmedTruthful,
      });
      setCaseData(updated);
      toast.success(`答辩已提交，回执编号：${updated.receipt?.receiptNo ?? ''}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '提交答辩失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 py-4">
        <div className="h-5 w-44 rounded bg-[#F1F3F4] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-[420px] rounded-2xl bg-[#F8F9FA] border border-[#E8EAED] animate-pulse" />
          <div className="lg:col-span-5 h-[420px] rounded-2xl bg-[#F8F9FA] border border-[#E8EAED] animate-pulse" />
        </div>
      </div>
    );
  }

  // Clean Google-style invalid link card
  if (notFound || !caseData) {
    return (
      <div className="py-12 flex justify-center">
        <div className="w-full max-w-[480px] rounded-2xl border border-[#E8EAED] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B91C1C]">
            <FileWarning className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[18px] font-medium text-[#202124]">
            协查应答链接无效或已失效
          </h1>
          <p className="mt-2 text-[13px] text-[#5F6368] leading-[1.65]">
            未检索到与令牌 <span className="font-mono text-[#202124]">{token || '(空)'}</span>{' '}
            匹配的涉诉协查工单。请核对短信或通知中的完整链接，或返回企业工单收件箱查看所有待办工单。
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 h-[38px] rounded-full bg-[#1A73E8] px-5 text-[13px] font-medium text-white hover:bg-[#1557B0] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>返回涉诉工单列表</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Case Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8EAED]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 h-[34px] rounded-full border border-[#DADCE0] bg-white px-3.5 text-[13px] text-[#3C4043] hover:bg-[#F1F3F4] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>返回列表</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[16px] font-medium text-[#202124] tabular-nums">
                {caseData.id}
              </span>
              <span className="text-[#DADCE0]" aria-hidden="true">
                |
              </span>
              <StatusDot status={caseData.status} />
              <span className="text-[#DADCE0]" aria-hidden="true">
                |
              </span>
              <TimeLabel text={caseData.deadlineText} tone={caseData.deadlineTone} />
            </div>
          </div>
        </div>

        <div className="text-[12px] text-[#5F6368] tabular-nums">
          答辩截止：<span className="text-[#202124] font-medium">{caseData.deadlineDueAt}</span>
        </div>
      </div>

      {/* Overdue / Warning Banner (only when pending & urgent) */}
      {caseData.responseStatus === 'pending' && caseData.deadlineTone === 'overdue' && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#991B1B]"
        >
          <ShieldAlert className="h-4.5 w-4.5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-medium">超期督办预警：</span>
            {caseData.investigationNote}
          </div>
        </div>
      )}

      {caseData.responseStatus === 'pending' && caseData.deadlineTone === 'warning' && (
        <div
          role="status"
          className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#92400E]"
        >
          <AlertTriangle className="h-4.5 w-4.5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-medium">答辩临期提醒：</span>
            {caseData.investigationNote}
          </div>
        </div>
      )}

      {/* Two-column Desktop Layout (Left 7/12, Right 5/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7/12: Desensitized Complaint Summary, Evidence, Timeline */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          {/* Desensitized Complaint Summary Card */}
          <section className="rounded-2xl border border-[#E8EAED] bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[12px] text-[#5F6368]">{caseData.category}</div>
                <h1 className="mt-1 text-[17px] font-medium text-[#202124] leading-snug">
                  {caseData.title}
                </h1>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[12px] text-[#5F6368]">游客诉求金额</div>
                <div className="mt-0.5 text-[20px] font-semibold text-[#202124] tabular-nums">
                  {formatCurrency(caseData.claimAmount)}
                </div>
              </div>
            </div>

            {/* Desensitized Key Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[#F8F9FA] border border-[#E8EAED] p-3.5 text-[12px]">
              <div>
                <div className="flex items-center gap-1 text-[#5F6368]">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>投诉人</span>
                </div>
                <div className="mt-1 font-medium text-[#202124]">{caseData.complainantName}</div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-[#5F6368]">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>联系电话（脱敏）</span>
                </div>
                <div className="mt-1 font-medium text-[#202124] tabular-nums">
                  {caseData.complainantPhoneMasked}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-[#5F6368]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>事发日期</span>
                </div>
                <div className="mt-1 font-medium text-[#202124] tabular-nums">
                  {caseData.incidentDate}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-[#5F6368]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>承办单位</span>
                </div>
                <div className="mt-1 font-medium text-[#202124] truncate" title={caseData.jurisdictionUnit}>
                  {caseData.handlerName}
                </div>
              </div>
            </div>

            {/* Complaint Detail */}
            <div className="space-y-3 text-[13px]">
              <div>
                <h2 className="text-[12px] font-medium text-[#5F6368]">投诉事实摘要（已脱敏）</h2>
                <p className="mt-1 text-[#202124] leading-[1.7]">{caseData.complaintSummary}</p>
              </div>

              <div className="pt-3 border-t border-[#F1F3F4]">
                <h2 className="text-[12px] font-medium text-[#5F6368]">游客具体诉求</h2>
                <p className="mt-1 text-[#202124] leading-[1.65]">{caseData.complainantDemand}</p>
              </div>

              {caseData.deadlineTone === 'normal' && (
                <div className="rounded-xl bg-[#E8F0FE]/60 border border-[#D3E3FD] px-3.5 py-2.5 text-[12px] text-[#174EA6]">
                  <span className="font-medium">协查提示：</span>
                  {caseData.investigationNote}
                </div>
              )}
            </div>
          </section>

          {/* Evidence Preview Cards */}
          <section className="rounded-2xl border border-[#E8EAED] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-medium text-[#202124]">
                游客举证材料（{caseData.evidences.length} 份）
              </h2>
              <span className="text-[12px] text-[#5F6368]">点击卡片核验脱敏凭证</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {caseData.evidences.map((ev) => (
                <EvidencePreviewCard key={ev.id} item={ev} />
              ))}
            </div>
          </section>

          {/* Concise Progress Timeline */}
          <section className="rounded-2xl border border-[#E8EAED] bg-white p-5 space-y-3.5">
            <h2 className="text-[14px] font-medium text-[#202124]">协查办理进度</h2>
            <ol className="space-y-4">
              {caseData.timeline.map((node, index) => {
                const isLast = index === caseData.timeline.length - 1;
                return (
                  <li key={node.id} className="relative flex gap-3">
                    {!isLast && (
                      <span
                        className="absolute left-[5px] top-4 bottom-[-18px] w-[1px] bg-[#E8EAED]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={cn(
                        'mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2',
                        node.current
                          ? 'border-[#1A73E8] bg-[#1A73E8]'
                          : 'border-[#DADCE0] bg-white',
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#202124]">{node.title}</span>
                        <span className="text-[12px] text-[#5F6368] tabular-nums">{node.time}</span>
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#5F6368]">{node.actor}</div>
                      <p className="mt-1 text-[13px] text-[#3C4043] leading-[1.55]">
                        {node.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* Right 5/12: Formal Response Form OR Official Receipt Card */}
        <div className="lg:col-span-5 min-w-0">
          <AnimatePresence mode="wait">
            {caseData.responseStatus === 'submitted' && caseData.receipt ? (
              <motion.div
                key="receipt"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <ResponseReceiptCard
                  caseData={caseData}
                  receipt={caseData.receipt}
                  onBackToInbox={() => navigate('/')}
                />
              </motion.div>
            ) : (
              <motion.section
                key="form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                aria-label="企业正式答辩表单"
                className="rounded-2xl border border-[#DADCE0] bg-white p-5"
              >
                <div className="pb-4 border-b border-[#E8EAED]">
                  <h2 className="text-[16px] font-medium text-[#202124]">提交正式答辩与和解意见</h2>
                  <p className="mt-1 text-[12px] text-[#5F6368]">
                    提交后将即时回传至 {caseData.jurisdictionUnit} 并生成正式回执编号。
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-5">
                  {/* 答辩说明 Textarea with gentle onBlur validation */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="enterprise-statement"
                        className="text-[13px] font-medium text-[#202124]"
                      >
                        答辩说明 <span className="text-[#B91C1C]">*</span>
                      </label>
                      <span className="text-[12px] text-[#5F6368] tabular-nums">
                        {trimmedStatement.length} / 500 字
                      </span>
                    </div>
                    <textarea
                      id="enterprise-statement"
                      rows={5}
                      maxLength={500}
                      value={statement}
                      onChange={(e) => setStatement(e.target.value)}
                      onBlur={() => setStatementTouched(true)}
                      placeholder="请客观陈述核查事实、订单/排房记录及拟采取的处理措施（不少于 15 字）..."
                      aria-invalid={Boolean(statementError)}
                      className={cn(
                        'mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-[13px] text-[#202124] leading-[1.6] transition-colors focus:outline-none',
                        statementError
                          ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                          : 'border-[#DADCE0] focus:border-[#1A73E8]',
                      )}
                    />
                    {statementError ? (
                      <p className="mt-1 text-[12px] text-[#B91C1C]">{statementError}</p>
                    ) : (
                      <p className="mt-1 text-[12px] text-[#5F6368]">
                        建议写明核实过程与责任界定，便于调解员快速推进。
                      </p>
                    )}
                  </div>

                  {/* 和解方案 Google Segmented Toggle */}
                  <div className="space-y-2.5">
                    <label className="block text-[13px] font-medium text-[#202124]">
                      和解退赔方案 <span className="text-[#B91C1C]">*</span>
                    </label>
                    <div
                      role="radiogroup"
                      aria-label="选择和解方案"
                      className="grid grid-cols-3 rounded-full border border-[#DADCE0] bg-[#F8F9FA] p-1"
                    >
                      {SETTLEMENT_OPTIONS.map((option) => {
                        const active = settlementPlan === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handlePlanChange(option.value)}
                            className={cn(
                              'h-[34px] rounded-full text-[13px] transition-colors cursor-pointer',
                              active
                                ? 'bg-[#D3E3FD] text-[#041E49] font-medium'
                                : 'text-[#5F6368] hover:text-[#202124]',
                            )}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Tabular-nums Amount Input */}
                    {settlementPlan !== 'reject' ? (
                      <div>
                        <label
                          htmlFor="proposed-amount"
                          className="block text-[12px] text-[#5F6368]"
                        >
                          {settlementPlan === 'full_refund'
                            ? '拟全额退赔金额（与游客诉求一致）'
                            : `拟部分退赔金额（最高 ${formatCurrency(caseData.claimAmount)}）`}
                        </label>
                        <div className="relative mt-1">
                          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#5F6368]">
                            ¥
                          </span>
                          <input
                            id="proposed-amount"
                            type="number"
                            step="0.01"
                            min="0"
                            max={caseData.claimAmount}
                            readOnly={settlementPlan === 'full_refund'}
                            value={amountInput}
                            onChange={(e) => setAmountInput(e.target.value)}
                            onBlur={() => setAmountTouched(true)}
                            aria-invalid={Boolean(amountError)}
                            className={cn(
                              'h-[40px] w-full rounded-xl border pl-8 pr-3.5 text-[14px] font-medium tabular-nums focus:outline-none',
                              settlementPlan === 'full_refund'
                                ? 'border-[#E8EAED] bg-[#F8F9FA] text-[#3C4043]'
                                : amountError
                                  ? 'border-[#B91C1C] bg-white text-[#202124]'
                                  : 'border-[#DADCE0] bg-white text-[#202124] focus:border-[#1A73E8]',
                            )}
                          />
                        </div>
                        {amountError && (
                          <p className="mt-1 text-[12px] text-[#B91C1C]">{amountError}</p>
                        )}
                      </div>
                    ) : (
                      <p className="rounded-lg bg-[#F8F9FA] border border-[#E8EAED] px-3 py-2 text-[12px] text-[#5F6368]">
                        选择“不同意”时，请在上方答辩说明中写明具体依据并附相关佐证材料。
                      </p>
                    )}
                  </div>

                  {/* Drag-and-Drop Mock Upload */}
                  <MockFileUploader
                    attachments={attachments}
                    onChange={setAttachments}
                    disabled={submitting}
                  />

                  {/* Required Truthfulness Checkbox */}
                  <div className="pt-1">
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={confirmedTruthful}
                        onChange={(e) => setConfirmedTruthful(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-[#DADCE0] accent-[#1A73E8] cursor-pointer"
                      />
                      <span className="text-[12px] text-[#3C4043] leading-[1.55]">
                        我方确认上述答辩陈述及随附佐证材料真实、准确、完整，愿承担相应的文旅市场协查责任。
                      </span>
                    </label>
                    {truthfulError && (
                      <p className="mt-1.5 text-[12px] text-[#B91C1C]">{truthfulError}</p>
                    )}
                  </div>

                  {/* Submit Footer with Width-Locked #1A73E8 Rounded-Full Button */}
                  <div className="pt-3 border-t border-[#E8EAED] flex items-center justify-between gap-3">
                    <span className="text-[12px] text-[#5F6368]">提交后生成唯一回执编号</span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 min-w-[152px] h-[40px] rounded-full bg-[#1A73E8] px-6 text-[14px] font-medium text-white hover:bg-[#1557B0] disabled:opacity-70 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>提交中...</span>
                        </>
                      ) : (
                        <span>提交正式答辩</span>
                      )}
                    </button>
                  </div>
                </form>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
