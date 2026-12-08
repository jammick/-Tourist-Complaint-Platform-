import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ClipboardCheck,
  Clock,
  FileWarning,
  MapPin,
  Phone,
  Scale,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { EvidencePreviewCard } from '../components/EvidencePreviewCard';
import { MockFileUploader } from '../components/MockFileUploader';
import { ResponseReceiptCard } from '../components/ResponseReceiptCard';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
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
  const prefersReduced = useReducedMotion();
  const { cases, submitResponse } = useEnterpriseStore();

  const [caseData, setCaseData] = useState<EnterpriseCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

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
    const promise = submitResponse(token, {
      statement: trimmedStatement,
      settlementPlan,
      proposedAmount: finalAmount,
      attachments,
      confirmedTruthful,
    });

    toast.promise(promise, {
      loading: '正在提交正式答辩与佐证材料…',
      success: (updated) => {
        setCaseData(updated);
        return `答辩已提交，回执编号：${updated.receipt?.receiptNo ?? ''}`;
      },
      error: (err) => (err instanceof Error ? err.message : '提交答辩失败，请重试'),
    });

    try {
      await promise;
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 py-2">
        <div className="h-24 w-full rounded-xl bg-subtle animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-[420px] rounded-xl bg-surface border border-line animate-pulse" />
          <div className="lg:col-span-5 h-[420px] rounded-xl bg-surface border border-line animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound || !caseData) {
    return (
      <div className="py-12 flex justify-center">
        <div className="w-full max-w-[480px] bento-shell">
          <div className="bento-card p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-danger-line bg-danger-bg text-danger">
              <FileWarning className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-[18px] font-semibold text-ink">
              协查应答链接无效或已失效
            </h1>
            <p className="mt-2 text-[14px] text-ink-2 leading-[1.65]">
              未检索到与令牌{' '}
              <span className="font-mono-code text-ink">{token || '(空)'}</span>{' '}
              匹配的涉诉协查工单。请核对短信或通知中的完整链接，或返回企业工单收件箱查看所有待办工单。
            </p>
            <div className="mt-6 flex justify-center">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/')}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                返回涉诉工单列表
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleQuickFillDraft = () => {
    setStatement(
      `经核查当日 PMS 排房记录，因海景主楼空调管线临时检修，前台将客人调整至 3 楼侧楼客房但未及时办理差价退还。我店诚恳致歉，同意按游客诉求退还差价 ${formatCurrency(caseData.claimAmount)} 并修订线上房型视野说明。`,
    );
    setStatementTouched(true);
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Deep Coastal Navy Command Dossier Banner (merges Breadcrumb + Action Directive) */}
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        aria-label="涉诉协查核心指令横幅"
        className="hero-coastal-dark rounded-xl px-5 py-3.5"
      >
        {/* Subtle Coastal Panorama & Coordinate Grid Overlay */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[44%] opacity-38 hidden md:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10 flex flex-col gap-2.5">
          {/* Top Row: Back button + Case Mono ID + Status Badges + Due Time */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex h-7 items-center gap-1.5 rounded-full glass-pill-dark px-3 text-[12px] font-medium text-surface hover:bg-surface/20 transition-colors duration-150"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>返回收件箱</span>
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full glass-pill-dark px-3 py-0.5 font-mono-code text-[13px] font-semibold text-brand-100 tabular-nums">
                <span>DOSSIER</span>
                <span className="text-surface">{caseData.id}</span>
              </span>

              <CaseStatusBadge status={caseData.status} />
              <DeadlineChip text={caseData.deadlineText} tone={caseData.deadlineTone} />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full glass-pill-dark px-3 py-1 text-[12px] text-brand-100 font-num tabular-nums">
              <Clock className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
              <span>
                法定答辩截止：<strong className="text-surface font-semibold">{caseData.deadlineDueAt}</strong>
              </span>
            </div>
          </div>

          {/* Bottom Row: Clear Official Action Directive + Jurisdiction */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-surface/12">
            <div className="flex items-center gap-2 text-[13px] text-brand-50 min-w-0">
              <ClipboardCheck className="h-4 w-4 text-teal-line shrink-0" aria-hidden="true" />
              <p className="truncate">
                <span className="font-semibold text-surface">需要您做什么：</span>
                {caseData.responseStatus === 'pending'
                  ? `请核对下方脱敏投诉卷宗与 3 份举证原件，于截止前在右侧提交书面答辩及和解方案。`
                  : `贵单位已完成正式答辩归档，右侧可随时查阅或复制官方回执编号。`}
              </p>
            </div>
            <span className="text-[12px] text-brand-100/85 shrink-0">
              协查机关：{caseData.jurisdictionUnit}（{caseData.handlerName}）
            </span>
          </div>
        </div>
      </motion.section>

      {/* Overdue / Warning Alert */}
      {caseData.responseStatus === 'pending' && caseData.deadlineTone === 'overdue' && (
        <div
          role="alert"
          className="rounded-lg border border-danger-line bg-danger-bg px-4 py-2.5 flex items-start gap-2.5 text-[13px] text-danger shadow-xs"
        >
          <ShieldAlert className="h-4.5 w-4.5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold">超期督办预警：</span>
            {caseData.investigationNote}
          </div>
        </div>
      )}

      {caseData.responseStatus === 'pending' && caseData.deadlineTone === 'warning' && (
        <div
          role="status"
          className="rounded-lg border border-warning-line bg-warning-bg px-4 py-2.5 flex items-start gap-2.5 text-[13px] text-warning shadow-xs"
        >
          <AlertTriangle className="h-4.5 w-4.5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold">答辩临期提醒：</span>
            {caseData.investigationNote}
          </div>
        </div>
      )}

      {/* Two-column Bento Split (Left 7/12 Dossier & Visual Gallery, Right Sticky 5/12 Response Studio) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left 7/12 */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 space-y-4 min-w-0"
        >
          {/* Desensitized Complaint Dossier Bento Card */}
          <div className="bento-shell">
            <section className="bento-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-xs bg-brand-50 border border-brand-200/80 px-2 py-0.5 text-[12px] font-medium text-brand-700">
                    <Scale className="h-3 w-3" aria-hidden="true" />
                    <span>{caseData.category}</span>
                  </span>
                  <h1 className="mt-2 text-[19px] font-semibold text-ink leading-snug">
                    {caseData.title}
                  </h1>
                </div>
                <div className="rounded-md inset-well px-3.5 py-2 text-right shrink-0">
                  <div className="text-[12px] text-ink-2">游客诉求金额</div>
                  <div className="mt-0.5 text-[22px] font-bold text-brand-700 font-num tabular-nums leading-tight">
                    {formatCurrency(caseData.claimAmount)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md inset-well p-3.5 text-[13px]">
                <div>
                  <div className="flex items-center gap-1 text-[12px] text-ink-2">
                    <User className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    <span>投诉人</span>
                  </div>
                  <div className="mt-1 font-semibold text-ink">{caseData.complainantName}</div>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[12px] text-ink-2">
                    <Phone className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    <span>联系电话（脱敏）</span>
                  </div>
                  <div className="mt-1 font-mono-code font-semibold text-ink tabular-nums">
                    {caseData.complainantPhoneMasked}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[12px] text-ink-2">
                    <Calendar className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    <span>事发日期</span>
                  </div>
                  <div className="mt-1 font-num font-semibold text-ink tabular-nums">
                    {caseData.incidentDate}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[12px] text-ink-2">
                    <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    <span>承办人员</span>
                  </div>
                  <div className="mt-1 font-semibold text-ink truncate" title={caseData.jurisdictionUnit}>
                    {caseData.handlerName}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[14px]">
                <div className="rounded-md border border-line bg-canvas/55 p-3.5">
                  <h2 className="text-[12px] font-semibold text-ink-2 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />
                    <span>投诉事实摘要（已脱敏）</span>
                  </h2>
                  <p className="mt-1.5 text-ink leading-[1.68]">
                    {caseData.complaintSummary}
                  </p>
                </div>

                <div className="rounded-md border border-brand-200/75 bg-brand-50/45 p-3.5 flex flex-col justify-between gap-2.5">
                  <div>
                    <h2 className="text-[12px] font-semibold text-brand-700 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
                      <span>游客具体诉求</span>
                    </h2>
                    <p className="mt-1.5 text-ink leading-[1.68]">
                      {caseData.complainantDemand}
                    </p>
                  </div>

                  {caseData.deadlineTone === 'normal' && (
                    <div className="rounded-sm bg-surface/90 border border-brand-200 px-3 py-2 text-[12px] text-brand-700">
                      <span className="font-semibold">协查提示：</span>
                      {caseData.investigationNote}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* 3-Column Multimedia Visual Evidence Bento Gallery (zero orphan cells!) */}
          <div className="bento-shell">
            <section className="bento-card p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold text-ink">
                    游客举证多媒体卷宗（<span className="font-num tabular-nums">{caseData.evidences.length}</span> 份）
                  </h2>
                  <p className="text-[12px] text-ink-2 mt-0.5">
                    已按政务隐私规范完成关键身份信息脱敏，点击任意凭证卡可放大核验
                  </p>
                </div>
                <span className="hidden sm:inline-flex items-center rounded-full inset-well px-2.5 py-1 text-[12px] font-mono-code text-ink-2">
                  4:3 ARCHIVE VIEW
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {caseData.evidences.map((ev) => (
                  <EvidencePreviewCard key={ev.id} item={ev} />
                ))}
              </div>
            </section>
          </div>

          {/* Progress Timeline Bento Card */}
          <div className="bento-shell">
            <section className="bento-card p-5 space-y-3.5">
              <h2 className="text-[16px] font-semibold text-ink">协查流转时间轴</h2>
              <ol className="space-y-4">
                {caseData.timeline.map((node, index) => {
                  const isLast = index === caseData.timeline.length - 1;
                  return (
                    <li key={node.id} className="relative flex gap-3.5">
                      {!isLast && (
                        <span
                          className="absolute left-[6px] top-4 bottom-[-18px] w-[1.5px] bg-line-strong/70"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={cn(
                          'mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2',
                          node.current
                            ? 'border-brand-600 bg-brand-600 ring-4 ring-brand-100'
                            : 'border-line-strong bg-surface',
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1 rounded-md border border-line/80 bg-canvas/45 px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-ink">{node.title}</span>
                          <span className="text-[12px] text-ink-2 font-mono-code tabular-nums">
                            {node.time}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[12px] text-brand-700 font-medium">{node.actor}</div>
                        <p className="mt-1 text-[13px] text-ink-2 leading-[1.6] max-w-[42em]">
                          {node.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </motion.div>

        {/* Right 5/12 Sticky Response Studio — Pinned Submit CTA fits above 720px fold at 1280x720 */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.09, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 lg:sticky lg:top-[74px] min-w-0"
        >
          <AnimatePresence mode="wait">
            {caseData.responseStatus === 'submitted' && caseData.receipt ? (
              <motion.div
                key="receipt"
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <ResponseReceiptCard
                  caseData={caseData}
                  receipt={caseData.receipt}
                  onBackToInbox={() => navigate('/')}
                />
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="bento-shell"
              >
                <section
                  aria-label="企业正式答辩表单"
                  className="bento-card flex flex-col overflow-hidden lg:max-h-[calc(100dvh-104px)]"
                >
                  <div className="shrink-0 px-4 py-2.5 border-b border-line bg-subtle/50 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold text-ink">提交正式答辩与和解意见</h2>
                      <p className="text-[12px] text-ink-2">
                        即时加密回传至 {caseData.jurisdictionUnit} 并生成唯一回执
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleQuickFillDraft}
                      className="inline-flex items-center gap-1 rounded-sm border border-line-strong bg-surface px-2.5 py-1 text-[12px] font-medium text-ink hover:border-ink shrink-0 transition-colors duration-150"
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>示例答辩词</span>
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="flex-1 min-h-0 flex flex-col">
                    <div className="flex-1 overflow-y-auto px-4 py-2.5 space-y-2.5">
                      {/* 答辩说明 */}
                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="enterprise-statement"
                            className="text-[13px] font-semibold text-ink"
                          >
                            书面答辩说明 <span className="text-danger">*</span>
                          </label>
                          <span className="text-[12px] text-ink-2 font-num tabular-nums">
                            {trimmedStatement.length} / 500 字
                          </span>
                        </div>
                        <textarea
                          id="enterprise-statement"
                          rows={2}
                          maxLength={500}
                          value={statement}
                          onChange={(e) => setStatement(e.target.value)}
                          onBlur={() => setStatementTouched(true)}
                          placeholder="请客观陈述核查事实、订单/排房记录及拟采取的处理措施（不少于 15 字）..."
                          aria-invalid={Boolean(statementError)}
                          className={cn(
                            'mt-1 w-full rounded-sm border bg-surface px-3 py-1.5 text-[14px] text-ink leading-[1.5] shadow-2xs transition-[border-color,box-shadow] duration-[150ms] focus:outline-none',
                            statementError
                              ? 'border-danger focus:border-danger'
                              : 'border-line-strong focus:border-brand-600 focus:shadow-[0_0_0_3px_rgba(21,94,170,0.12)]',
                          )}
                        />
                        {statementError && (
                          <p className="mt-1 text-[12px] text-danger">{statementError}</p>
                        )}
                      </div>

                      {/* 和解方案 SegmentedTabs (spring pill variant) */}
                      <div className="space-y-1.5">
                        <label className="block text-[13px] font-semibold text-ink">
                          和解退赔方案 <span className="text-danger">*</span>
                        </label>
                        <SegmentedTabs
                          items={SETTLEMENT_OPTIONS}
                          value={settlementPlan}
                          onChange={handlePlanChange}
                          variant="pill"
                          size="desktop"
                          className="w-full grid grid-cols-3"
                        />

                        {settlementPlan !== 'reject' ? (
                          <div>
                            <label
                              htmlFor="proposed-amount"
                              className="block text-[12px] text-ink-2"
                            >
                              {settlementPlan === 'full_refund'
                                ? '拟全额退赔金额（与游客诉求一致）'
                                : `拟部分退赔金额（最高 ${formatCurrency(caseData.claimAmount)}）`}
                            </label>
                            <div className="relative mt-1">
                              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] font-semibold text-brand-700">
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
                                  'h-8.5 w-full rounded-sm border pl-7 pr-3 text-[14px] font-semibold font-num tabular-nums focus:outline-none',
                                  settlementPlan === 'full_refund'
                                    ? 'inset-well text-brand-900'
                                    : amountError
                                      ? 'border-danger bg-surface text-ink'
                                      : 'border-line-strong bg-surface text-ink focus:border-brand-600',
                                )}
                              />
                            </div>
                            {amountError && (
                              <p className="mt-1 text-[12px] text-danger">{amountError}</p>
                            )}
                          </div>
                        ) : (
                          <p className="rounded-sm inset-well px-3 py-1.5 text-[12px] text-ink-2">
                            选择“不同意”时，请在上方答辩说明中写明具体依据并附相关佐证材料。
                          </p>
                        )}
                      </div>

                      {/* Mock Upload */}
                      <MockFileUploader
                        attachments={attachments}
                        onChange={setAttachments}
                        disabled={submitting}
                      />
                    </div>

                    {/* Pinned Footer inside card (always visible at 1280x720 without page scroll) */}
                    <div className="shrink-0 border-t border-line bg-subtle/45 px-4 py-2.5 space-y-2">
                      <div>
                        <label className="flex items-start gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={confirmedTruthful}
                            onChange={(e) => setConfirmedTruthful(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-line-strong accent-brand-600 cursor-pointer shrink-0"
                          />
                          <span className="text-[12.5px] text-ink leading-snug">
                            我方确认上述答辩陈述及佐证材料真实、准确、完整。
                          </span>
                        </label>
                        {truthfulError && (
                          <p className="mt-0.5 text-[12px] text-danger">{truthfulError}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[12px] text-ink-2">提交后生成唯一回执编号</span>
                        <Button
                          type="submit"
                          variant="primary"
                          size="md"
                          loading={submitting}
                          className="min-w-[148px]"
                        >
                          提交正式答辩
                        </Button>
                      </div>
                    </div>
                  </form>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
