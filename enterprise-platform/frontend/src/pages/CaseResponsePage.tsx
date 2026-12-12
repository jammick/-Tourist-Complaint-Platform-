import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  FileWarning,
  Phone,
  Scale,
  ShieldAlert,
  Sparkles,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { EvidencePreviewCard } from '../components/EvidencePreviewCard';
import { MockFileUploader } from '../components/MockFileUploader';
import { ResponseReceiptCard } from '../components/ResponseReceiptCard';
import { AiSuggestionCard } from '../components/ui/AiSuggestionCard';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { downloadSettlementPdf, fetchCaseByToken } from '../services/enterpriseService';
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
  { value: 'reject', label: '拒绝退赔' },
];

export function CaseResponsePage() {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { cases, submitResponse, terminateCase, decideAi } = useEnterpriseStore();

  const [caseData, setCaseData] = useState<EnterpriseCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [editingRevision, setEditingRevision] = useState(false);
  const [statement, setStatement] = useState('');
  const [statementTouched, setStatementTouched] = useState(false);
  const [settlementPlan, setSettlementPlan] = useState<SettlementPlan>('full_refund');
  const [amountInput, setAmountInput] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [confirmedTruthful, setConfirmedTruthful] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [terminateOpen, setTerminateOpen] = useState(false);
  const [terminateReason, setTerminateReason] = useState('');
  const [terminating, setTerminating] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setEditingRevision(false);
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
        ? '请填写协商说明或核查结论，便于消费者查看确认。'
        : trimmedStatement.length < 15
          ? `协商说明需不少于 15 字（当前 ${trimmedStatement.length} 字）。`
          : null
      : null;

  const parsedAmount = Number(amountInput);
  const amountError =
    settlementPlan === 'partial_refund' && (amountTouched || submitAttempted)
      ? !amountInput.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0
        ? '请输入大于 0 的拟退赔金额。'
        : caseData && parsedAmount > caseData.claimAmount
          ? `部分退赔金额不应高于消费者诉求金额 ${formatCurrency(caseData.claimAmount)}。`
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
      loading: '正在同步协商方案与协议草案…',
      success: (updated) => {
        setCaseData(updated);
        setEditingRevision(false);
        return updated.status === '未达成'
          ? `已归档为未达成，回执号：${updated.receipt?.receiptNo ?? ''}`
          : `协商方案已同步，回执编号：${updated.receipt?.receiptNo ?? ''}`;
      },
      error: (err) => (err instanceof Error ? err.message : '提交协商方案失败，请重试'),
    });

    try {
      await promise;
    } finally {
      setSubmitting(false);
    }
  };

  const handleTerminateConfirm = async () => {
    const trimmed = terminateReason.trim();
    if (trimmed.length < 10) {
      toast.error('请填写至少 10 字终止协商原因说明');
      return;
    }
    setTerminating(true);
    try {
      const updated = await terminateCase(token, trimmed);
      setCaseData(updated);
      setTerminateOpen(false);
      setTerminateReason('');
      setEditingRevision(false);
      toast.success('已终止协商并归档为「未达成」');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '终止协商失败');
    } finally {
      setTerminating(false);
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
              协商工单链接无效或不存在
            </h1>
            <p className="mt-2 text-[14px] text-ink-2 leading-[1.65]">
              未检索到与令牌{' '}
              <span className="font-mono-code text-ink">{token || '(空)'}</span>{' '}
              匹配的工单。请返回企业工单台账查看全部待处理事项。
            </p>
            <div className="mt-6 flex justify-center">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/')}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                返回工单台账
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isTerminal = caseData.status === '已和解' || caseData.status === '未达成';
  const showReceiptView =
    !editingRevision &&
    (isTerminal || (caseData.status === '协商中' && Boolean(caseData.receipt)));

  const handleQuickFillDraft = () => {
    setStatement(
      `经核查当日服务记录与消费者提供的订单凭据，对造成的不佳消费体验深表歉意。我方同意办理 ${formatCurrency(caseData.claimAmount)} 退赔补偿，诚邀您确认本协商方案。`,
    );
    setStatementTouched(true);
  };

  const handleEditRevision = () => {
    if (caseData.receipt) {
      setStatement(caseData.receipt.statement);
      setSettlementPlan(caseData.receipt.settlementPlan);
      setAmountInput(caseData.receipt.proposedAmount.toFixed(2));
      setAttachments(caseData.receipt.attachments ?? []);
    }
    setConfirmedTruthful(false);
    setSubmitAttempted(false);
    setEditingRevision(true);
  };

  const handleAdoptAi = (plan: SettlementPlan, amount: number, draftReply: string) => {
    setSettlementPlan(plan);
    setAmountInput(amount.toFixed(2));
    setStatement(draftReply);
    setStatementTouched(true);
    setAmountTouched(true);
    if (caseData.status === '协商中') {
      setEditingRevision(true);
    }
    void decideAi(token, 'accepted');
    toast.success('已将 AI 协商建议填入右侧方案表单');
  };

  return (
    <div className="space-y-3.5">
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        aria-label="工单直连协商指令横幅"
        className="hero-coastal-dark rounded-xl px-5 py-3.5"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[44%] opacity-38 hidden md:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex h-7 items-center gap-1.5 rounded-full glass-pill-dark px-3 text-[12px] font-medium text-surface hover:bg-surface/20 transition-colors duration-150"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>返回台账</span>
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full glass-pill-dark px-3 py-0.5 font-mono-code text-[13px] font-semibold text-brand-100 tabular-nums">
                <span>TICKET</span>
                <span className="text-surface">{caseData.id}</span>
              </span>

              <CaseStatusBadge status={caseData.status} />
              <DeadlineChip text={caseData.deadlineText} tone={caseData.deadlineTone} />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full glass-pill-dark px-3 py-1 text-[12px] text-brand-100 font-num tabular-nums">
              <Clock className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
              <span>
                处理参考时限：<strong className="text-surface font-semibold">{caseData.deadlineDueAt}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-surface/12">
            <div className="flex items-center gap-2 text-[13px] text-brand-50 min-w-0">
              <ClipboardCheck className="h-4 w-4 text-teal-line shrink-0" aria-hidden="true" />
              <p className="truncate">
                <span className="font-semibold text-surface">当前阶段指引：</span>
                {caseData.status === '待处理'
                  ? '请核对下方消费者脱敏诉求与举证，在右侧提交协商退赔或解释方案。'
                  : caseData.status === '协商中'
                    ? '方案已推送消费者确认；沟通中如需修改金额，可随时调整并重新发送协议。'
                    : caseData.status === '已和解'
                      ? '消费者已签字同意协商方案，可随时下载带水印电子和解协议 PDF 留存。'
                      : '本次直连协商已结束（未达成一致），相关沟通与原因已归档。'}
              </p>
            </div>
            <span className="text-[12px] text-brand-100/85 shrink-0">
              涉事企业：{caseData.enterpriseName} · {caseData.district}
            </span>
          </div>
        </div>
      </motion.section>

      {caseData.status === '待处理' && caseData.deadlineTone === 'overdue' && (
        <div
          role="alert"
          className="rounded-lg border border-danger-line bg-danger-bg px-4 py-2.5 flex items-start gap-2.5 text-[13px] text-danger shadow-xs"
        >
          <ShieldAlert className="h-4.5 w-4.5 text-danger shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold">24 小时响应超期预警：</span>
            该客诉已超出首次响应时限，请优先核查并向消费者反馈处理方案。
          </div>
        </div>
      )}

      {caseData.status === '待处理' && caseData.deadlineTone === 'warning' && (
        <div
          role="status"
          className="rounded-lg border border-warning-line bg-warning-bg px-4 py-2.5 flex items-start gap-2.5 text-[13px] text-warning shadow-xs"
        >
          <AlertTriangle className="h-4.5 w-4.5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold">响应临期提醒：</span>
            距离 24 小时首次响应截止仅剩数小时，及时协商有助于避免满意度下降。
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left 7/12 */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 space-y-4 min-w-0"
        >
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
                  <div className="text-[12px] text-ink-2">消费者诉求金额</div>
                  <div className="mt-0.5 text-[22px] font-bold text-brand-700 font-num tabular-nums leading-tight">
                    {formatCurrency(caseData.claimAmount)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md inset-well p-3.5 text-[13px]">
                <div>
                  <div className="flex items-center gap-1 text-[12px] text-ink-2">
                    <User className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    <span>消费者</span>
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
                    <span>消费发生日期</span>
                  </div>
                  <div className="mt-1 font-num font-semibold text-ink tabular-nums">
                    {caseData.incidentDate}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1 text-[12px] text-ink-2">
                    <Building2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    <span>涉事经营主体</span>
                  </div>
                  <div className="mt-1 font-semibold text-ink truncate" title={caseData.enterpriseName}>
                    {caseData.enterpriseName}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[14px]">
                <div className="rounded-md border border-line bg-canvas/55 p-3.5">
                  <h2 className="text-[12px] font-semibold text-ink-2 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />
                    <span>客诉事实摘要</span>
                  </h2>
                  <p className="mt-1.5 text-ink leading-[1.68]">{caseData.complaintSummary}</p>
                </div>

                <div className="rounded-md border border-line bg-subtle/40 p-3.5">
                  <h2 className="text-[12px] font-semibold text-ink flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-ink" aria-hidden="true" />
                    <span>消费者具体诉求</span>
                  </h2>
                  <p className="mt-1.5 text-ink leading-[1.68]">{caseData.complainantDemand}</p>
                </div>
              </div>

              {caseData.closeReason && (
                <div className="rounded-md border border-warning-line bg-warning-bg px-3.5 py-2.5 text-[13px] text-warning">
                  <span className="font-semibold">协商未达成原因：</span>
                  {caseData.closeReason}
                </div>
              )}
            </section>
          </div>

          {caseData.aiAssist && (
            <AiSuggestionCard
              assist={caseData.aiAssist}
              claimAmount={caseData.claimAmount}
              readonly={isTerminal}
              onAdopt={handleAdoptAi}
              onModify={(note) => {
                void decideAi(token, 'modified', note);
                toast.success('已保存 AI 协商调整备注');
              }}
              onIgnore={() => {
                void decideAi(token, 'ignored');
                toast.info('已忽略本条 AI 参考建议');
              }}
            />
          )}

          {caseData.settlementDoc && (
            <div className="bento-shell">
              <section className="bento-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-ink" aria-hidden="true" />
                    <h2 className="text-[15px] font-semibold text-ink">
                      《涉旅消费争议协商和解协议书》
                    </h2>
                    <span className="rounded-xs border border-line bg-subtle px-2 py-0.5 font-mono-code text-[11.5px] text-ink-2">
                      {caseData.settlementDoc.docNo}
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void downloadSettlementPdf(token, caseData)}
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                  >
                    下载协议 PDF
                  </Button>
                </div>

                <div className="rounded-md inset-well p-3.5 text-[13px] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-2">
                      签署状态：<strong className="text-ink">{caseData.settlementDoc.signedStatus}</strong>
                      {caseData.settlementDoc.touristSignedAt && (
                        <span className="ml-2 font-num tabular-nums text-ink-2">
                          ({caseData.settlementDoc.touristSignedAt})
                        </span>
                      )}
                    </span>
                    <span className="font-num tabular-nums font-bold text-ink">
                      约定退赔 {formatCurrency(caseData.settlementDoc.refundAmount)}
                    </span>
                  </div>
                  <ul className="space-y-1 text-ink-2 list-decimal pl-5">
                    {caseData.settlementDoc.terms.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          )}

          <div className="bento-shell">
            <section className="bento-card p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold text-ink">
                    消费者举证材料（<span className="font-num tabular-nums">{caseData.evidences.length}</span> 份）
                  </h2>
                  <p className="text-[12px] text-ink-2 mt-0.5">
                    已对敏感身份信息脱敏，点击凭证卡可查看结构化核验快照
                  </p>
                </div>
              </div>
              {caseData.evidences.length === 0 ? (
                <p className="text-[13px] text-ink-3 py-2">暂未上传多媒体举证附件。</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {caseData.evidences.map((ev) => (
                    <EvidencePreviewCard key={ev.id} item={ev} />
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="bento-shell">
            <section className="bento-card p-5 space-y-3.5">
              <h2 className="text-[16px] font-semibold text-ink">双方直连协商时间轴</h2>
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

        {/* Right 5/12 Sticky Response Studio */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.09, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 lg:sticky lg:top-[74px] space-y-3 min-w-0"
        >
          <AnimatePresence mode="wait">
            {showReceiptView && caseData.receipt ? (
              <motion.div
                key="receipt"
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-3"
              >
                <ResponseReceiptCard
                  caseData={caseData}
                  receipt={caseData.receipt}
                  onEditRevision={
                    caseData.status === '协商中' ? handleEditRevision : undefined
                  }
                  onDownloadPdf={
                    caseData.settlementDoc
                      ? () => void downloadSettlementPdf(token, caseData)
                      : undefined
                  }
                  onBackToInbox={() => navigate('/')}
                />
                {caseData.status === '协商中' && (
                  <div className="flex justify-end">
                    <Button
                      variant="danger-outline"
                      size="sm"
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                      onClick={() => setTerminateOpen(true)}
                    >
                      无法协商 · 标记未达成
                    </Button>
                  </div>
                )}
              </motion.div>
            ) : isTerminal ? (
              <motion.div key="terminal-empty" className="bento-shell">
                <section className="bento-card p-6 text-center space-y-3">
                  <CaseStatusBadge status={caseData.status} size="md" />
                  <h2 className="text-[16px] font-semibold text-ink">本工单已完结归档</h2>
                  <p className="text-[13.5px] text-ink-2">
                    {caseData.closeReason || '当前协商流程已完成。'}
                  </p>
                  <Button variant="primary" size="md" onClick={() => navigate('/')}>
                    返回工单台账
                  </Button>
                </section>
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
                  aria-label="企业协商方案表单"
                  className="bento-card flex flex-col overflow-hidden lg:max-h-[calc(100dvh-104px)]"
                >
                  <div className="shrink-0 px-4 py-2.5 border-b border-line bg-subtle/50 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold text-ink">
                        {editingRevision ? '调整协商退赔方案' : '提交协商处理方案'}
                      </h2>
                      <p className="text-[12px] text-ink-2">
                        提交全额/部分退赔后将直接同步游客确认签字
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {editingRevision && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingRevision(false)}
                        >
                          取消修订
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={handleQuickFillDraft}
                        className="inline-flex items-center gap-1 rounded-sm border border-line-strong bg-surface px-2.5 py-1 text-[12px] font-medium text-ink hover:border-ink shrink-0 transition-colors duration-150"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>示例模板</span>
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="flex-1 min-h-0 flex flex-col">
                    <div className="flex-1 overflow-y-auto px-4 py-2.5 space-y-2.5">
                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="enterprise-statement"
                            className="text-[13px] font-semibold text-ink"
                          >
                            核查说明与回复内容 <span className="text-danger">*</span>
                          </label>
                          <span className="text-[12px] text-ink-2 font-num tabular-nums">
                            {trimmedStatement.length} / 500 字
                          </span>
                        </div>
                        <textarea
                          id="enterprise-statement"
                          rows={3}
                          maxLength={500}
                          value={statement}
                          onChange={(e) => setStatement(e.target.value)}
                          onBlur={() => setStatementTouched(true)}
                          placeholder="请向消费者客观说明核查结果、致歉或拒绝理由及具体处理承诺（不少于 15 字）..."
                          aria-invalid={Boolean(statementError)}
                          className={cn(
                            'mt-1 w-full rounded-sm border bg-surface px-3 py-1.5 text-[14px] text-ink leading-[1.5] shadow-2xs transition-[border-color,box-shadow] duration-[150ms] focus:outline-none',
                            statementError
                              ? 'border-danger focus:border-danger'
                              : 'border-line-strong focus:border-ink',
                          )}
                        />
                        {statementError && (
                          <p className="mt-1 text-[12px] text-danger">{statementError}</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[13px] font-semibold text-ink">
                          协商退赔方案 <span className="text-danger">*</span>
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
                                ? '拟全额退赔金额（与消费者诉求一致）'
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
                                      : 'border-line-strong bg-surface text-ink focus:border-ink',
                                )}
                              />
                            </div>
                            {amountError && (
                              <p className="mt-1 text-[12px] text-danger">{amountError}</p>
                            )}
                          </div>
                        ) : (
                          <p className="rounded-sm border border-warning-line bg-warning-bg px-3 py-2 text-[12px] text-warning">
                            选择「拒绝退赔」提交后，工单将直接结束协商并流转为「未达成」终态。
                          </p>
                        )}
                      </div>

                      <MockFileUploader
                        attachments={attachments}
                        onChange={setAttachments}
                        disabled={submitting}
                      />
                    </div>

                    <div className="shrink-0 border-t border-line bg-subtle/45 px-4 py-2.5 space-y-2">
                      <div>
                        <label className="flex items-start gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={confirmedTruthful}
                            onChange={(e) => setConfirmedTruthful(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-line-strong accent-ink cursor-pointer shrink-0"
                          />
                          <span className="text-[12.5px] text-ink leading-snug">
                            我方确认上述说明及协商方案承诺真实、准确、有效。
                          </span>
                        </label>
                        {truthfulError && (
                          <p className="mt-0.5 text-[12px] text-danger">{truthfulError}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[12px] text-ink-2">
                          {settlementPlan === 'reject'
                            ? '提交后归档为未达成'
                            : '同步生成电子和解协议'}
                        </span>
                        <Button
                          type="submit"
                          variant="primary"
                          size="md"
                          loading={submitting}
                          className="min-w-[148px]"
                        >
                          {settlementPlan === 'reject'
                            ? '确认拒绝并结束'
                            : editingRevision
                              ? '更新协商方案'
                              : '发送协商方案'}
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

      {/* Terminate Negotiation Dialog */}
      <Dialog.Root open={terminateOpen} onOpenChange={setTerminateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line-strong bg-surface p-5 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-2">
              <Dialog.Title className="text-[16px] font-semibold text-ink">
                确认终止协商（标记为未达成）
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="关闭弹窗"
                  className="p-1 rounded-sm text-ink-3 hover:bg-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <Dialog.Description className="text-[13.5px] text-ink-2 leading-relaxed">
              终止后当前工单将转为「未达成」终态，待签署和解协议同步作废，且操作不可撤回。请填写具体终止原因：
            </Dialog.Description>

            <textarea
              rows={3}
              value={terminateReason}
              onChange={(e) => setTerminateReason(e.target.value)}
              placeholder="例如：双方就赔付金额分歧较大，经多次电话与在线沟通仍未能达成一致（至少 10 字）..."
              className="w-full rounded-sm border border-line-strong bg-surface px-3 py-2 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-ink"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => setTerminateOpen(false)}>
                取消
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                loading={terminating}
                onClick={() => void handleTerminateConfirm()}
              >
                确认标记未达成
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
