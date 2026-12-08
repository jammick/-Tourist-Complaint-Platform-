import { useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Select from '@radix-ui/react-select';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  FileCheck2,
  Link2,
  PauseCircle,
  PlayCircle,
  Printer,
  Send,
  Siren,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { CaseStatus, District, EvidenceItem } from '../types/case';
import { cn } from '../utils/cn';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { AiSuggestionCard } from '../components/ui/AiSuggestionCard';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import {
  EvidenceIllustration,
  HaizhouCoastalPanorama,
  resolveArtworkKind,
} from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { MaskedText } from '../components/ui/MaskedText';

const DISTRICTS: District[] = ['海州区', '云山区', '滨湖区'];

const ASSIGNEES: Record<District, string[]> = {
  海州区: ['陈明（海州区文旅局）', '赵静（海州区文旅局）'],
  云山区: ['刘强（云山区文旅局）', '宋杰（云山区文旅局）'],
  滨湖区: ['周敏（滨湖区文旅局）', '许磊（滨湖区文旅局）'],
};

const WORKFLOW_STAGES = [
  '提交',
  '预审',
  '受理',
  '管辖分派',
  '调查答辩',
  '调解',
  '结案',
  '回访',
] as const;

function getStageIndex(status: CaseStatus): number {
  switch (status) {
    case '待受理':
      return 1;
    case '处理中':
      return 4;
    case '调解中':
      return 5;
    case '已移送':
    case '已结案':
      return 7;
    default:
      return 1;
  }
}

function getNextStepText(status: CaseStatus, isLeader: boolean): string {
  if (isLeader) return '可查阅卷宗并下达督办批示';
  switch (status) {
    case '待受理':
      return '核定管辖地并确认受理分派';
    case '处理中':
      return '核查企业答辩并转入调解或移送';
    case '调解中':
      return '确认退赔方案并达成调解结案';
    case '已移送':
      return '已移送文化市场综合执法支队';
    case '已结案':
      return '主流程已办结，可记录回访';
  }
}

type DangerActionType = 'reject' | 'transfer' | 'terminate' | 'close' | null;

export function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const anchorLayoutId = useId();
  const prefersReduced = useReducedMotion();
  const cases = useAppStore((s) => s.cases);
  const role = useAppStore((s) => s.role);
  const acceptAndAssignCase = useAppStore((s) => s.acceptAndAssignCase);
  const transitionCaseStatus = useAppStore((s) => s.transitionCaseStatus);
  const updateAssistState = useAppStore((s) => s.updateAssistState);
  const toggleClockPause = useAppStore((s) => s.toggleClockPause);
  const addTimelineNote = useAppStore((s) => s.addTimelineNote);
  const updateMediationRefund = useAppStore((s) => s.updateMediationRefund);

  const item = cases.find((c) => c.id === id);

  const [lightboxEvidence, setLightboxEvidence] = useState<EvidenceItem | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<'info' | 'evidence' | 'doc' | 'timeline'>('info');
  const [statusHighlight, setStatusHighlight] = useState(false);

  const [selectedDistrict, setSelectedDistrict] = useState<District>(
    item?.assist.suggestedDistrict ?? item?.district ?? '海州区',
  );
  const [selectedAssignee, setSelectedAssignee] = useState<string>(
    ASSIGNEES[item?.assist.suggestedDistrict ?? item?.district ?? '海州区'][0] ??
      '陈明（海州区文旅局）',
  );
  const [refundInput, setRefundInput] = useState<string>(
    item ? String(item.mediation.refundAmount) : '0',
  );
  const [remarkInput, setRemarkInput] = useState('');
  const [dangerAction, setDangerAction] = useState<DangerActionType>(null);

  if (!item) {
    return (
      <div className="p-8">
        <EmptyState
          title="未找到对应案件"
          description={`案件编号 ${id ?? ''} 不存在或已被重置。`}
          actionLabel="返回案件中心"
          onAction={() => window.history.back()}
        />
      </div>
    );
  }

  const enterpriseLink = `http://localhost:5175/respond/demo-${item.id}`;
  const isLeaderReadonly = role === '督办领导';
  const actorName = role === '受理员' ? '王芳' : role === '承办员' ? '陈明' : '林督办';
  const isUrgent =
    item.status !== '已结案' &&
    item.status !== '已移送' &&
    (item.urgency === 'overdue' || item.category === '跟团强制购物');
  const currentStageIdx = getStageIndex(item.status);

  const pulseStatusChange = () => {
    setStatusHighlight(true);
    window.setTimeout(() => setStatusHighlight(false), 260);
  };

  const scrollToSection = (sec: 'info' | 'evidence' | 'doc' | 'timeline') => {
    setActiveAnchor(sec);
    const el = document.getElementById(`sec-${sec}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyEnterpriseLink = async () => {
    try {
      await navigator.clipboard.writeText(enterpriseLink);
      toast.success('已复制企业免登录应答链接');
    } catch {
      toast.success(`企业应答链接：${enterpriseLink}`);
    }
  };

  const handleDistrictChange = (d: District) => {
    setSelectedDistrict(d);
    setSelectedAssignee(ASSIGNEES[d][0] ?? '');
  };

  const handleAcceptAssign = () => {
    acceptAndAssignCase(item.id, selectedDistrict, selectedAssignee);
    pulseStatusChange();
    toast.success(`已受理案件并分派至 ${selectedDistrict} · ${selectedAssignee}`);
  };

  const handleEnterMediation = () => {
    transitionCaseStatus(
      item.id,
      '调解中',
      '转入调解环节',
      '已完成事实核查与企业答辩核验，现组织投诉双方开展线上调解。',
    );
    pulseStatusChange();
    toast.success('案件已转入「调解中」');
  };

  const handleConfirmDanger = (reason: string) => {
    if (dangerAction === 'reject') {
      transitionCaseStatus(item.id, '已结案', '作出不予受理决定', reason);
      toast.success('已记录不予受理决定并归档');
    } else if (dangerAction === 'transfer') {
      transitionCaseStatus(item.id, '已移送', '转执法移送', reason);
      toast.success('案件已移送海州市文化市场综合执法支队');
    } else if (dangerAction === 'terminate') {
      transitionCaseStatus(item.id, '已移送', '终止调解并转执法', reason);
      toast.success('已终止调解并移送执法部门处理');
    } else if (dangerAction === 'close') {
      const parsed = Number(refundInput);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        updateMediationRefund(item.id, parsed);
      }
      transitionCaseStatus(item.id, '已结案', '调解达成并结案归档', reason);
      toast.success('调解已达成，案件按期结案归档');
    }
    pulseStatusChange();
    setDangerAction(null);
  };

  const handlePostRemark = () => {
    if (remarkInput.trim().length < 2) {
      toast.error('请输入具体批示或办理备注');
      return;
    }
    addTimelineNote(
      item.id,
      isLeaderReadonly ? '督办领导批示' : '补充办理记录',
      remarkInput.trim(),
    );
    setRemarkInput('');
    pulseStatusChange();
    toast.success(isLeaderReadonly ? '督办批示已记入流转时间轴' : '办理记录已保存');
  };

  const dangerDialogConfig: Record<
    Exclude<DangerActionType, null>,
    { title: string; description: string; confirmLabel: string; danger: boolean }
  > = {
    reject: {
      title: '确认作出「不予受理」决定？',
      description: '不予受理属于不可逆节点，系统将向游客告知依据并结束本次投诉流程。',
      confirmLabel: '确认不予受理',
      danger: true,
    },
    transfer: {
      title: '确认「转执法移送」？',
      description: '案件涉嫌行政违法线索，移送文化市场综合执法支队后本平台将不再进行民事调解。',
      confirmLabel: '确认移送执法',
      danger: true,
    },
    terminate: {
      title: '确认「终止调解并转执法」？',
      description: '终止调解后将生成终止调解记录并将涉案线索移送执法部门处理。',
      confirmLabel: '确认终止并移送',
      danger: true,
    },
    close: {
      title: '确认「调解达成并结案」？',
      description: '结案后案件状态将锁定为已结案并归档，请确认退费或赔付方案已获双方认可。',
      confirmLabel: '确认结案归档',
      danger: false,
    },
  };

  return (
    <div className="space-y-4">
      {/* Deep Coastal Case Dossier Hero + Luminous 8-Stage Stepper */}
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="hero-coastal-dark rounded-xl p-5 sm:px-6"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[42%] opacity-40 hidden lg:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-start gap-3">
            <Link
              to="/cases"
              className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full glass-pill-dark text-surface transition-colors duration-150 hover:bg-surface/20"
              aria-label="返回案件列表"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full glass-pill-dark px-3 py-0.5 font-mono-code tabular-nums text-[13px] font-semibold text-surface">
                  <span>CASE</span>
                  <span className="text-brand-100">{item.caseNo}</span>
                </span>
                <CaseStatusBadge status={item.status} highlight={statusHighlight} />
                <DeadlineChip
                  text={item.timeText}
                  urgency={item.urgency}
                  paused={item.clockPaused}
                />
              </div>
              <h1 className="mt-2 text-[20px] sm:text-[22px] font-semibold text-surface leading-snug">
                {item.title}
              </h1>
            </div>
          </div>

          {/* 8-Stage Luminous Frosted Stepper */}
          <ol
            aria-label="案件办理流程阶段"
            className="mt-4 grid grid-cols-4 sm:grid-cols-8 gap-2 border-t border-surface/15 pt-4"
          >
            {WORKFLOW_STAGES.map((stage, idx) => {
              const done = idx < currentStageIdx;
              const current = idx === currentStageIdx;
              return (
                <li key={stage} className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={cn(
                      'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11.5px] font-num font-bold',
                      done
                        ? 'bg-teal/30 border border-teal-line/70 text-teal-line'
                        : current
                          ? 'bg-surface text-brand-900 ring-4 ring-surface/25'
                          : 'bg-surface/10 border border-surface/20 text-brand-200/70',
                    )}
                  >
                    {done ? <Check className="h-3 w-3" strokeWidth={2.8} /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      'text-[12px] leading-tight truncate',
                      current
                        ? 'font-semibold text-surface'
                        : done
                          ? 'font-medium text-brand-100'
                          : 'text-brand-200/65',
                    )}
                  >
                    {stage}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </motion.section>

      {/* BR-06 Urgent Escalation Banner — ONLY solid red surface allowed across the app */}
      {isUrgent && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger px-4 py-3 text-surface shadow-md"
        >
          <div className="flex items-center gap-2.5 text-[14px] font-medium">
            <Siren className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              紧急升级督办（{item.category === '跟团强制购物' ? '强制购物高危线索' : '办结时限超期'}）：
              {item.urgency === 'overdue'
                ? '本案已超期且需优先处置，请立即核查并决定是否移送执法。'
                : '涉及高风险维权线索，已开启市局重点督办通道。'}
            </span>
          </div>
          <span className="font-num tabular-nums shrink-0 rounded-xs bg-surface/15 px-2.5 py-0.5 text-[12px] font-semibold">
            {item.timeText}
          </span>
        </div>
      )}

      {/* 3-Second TL;DR Double-Bezel Bento Summary Strip */}
      <div className="bento-shell">
        <section
          aria-label="案件三秒摘要"
          className="bento-card border-l-[3.5px] border-l-brand-600 p-4"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-md inset-well px-3.5 py-2.5 min-w-0">
              <div className="text-[12px] font-medium text-ink-2">核心争议诉求</div>
              <div className="mt-0.5 text-[13.5px] font-semibold text-ink line-clamp-2">
                {item.summary}
              </div>
            </div>
            <div className="rounded-md inset-well px-3.5 py-2.5">
              <div className="text-[12px] font-medium text-ink-2">涉案诉求金额</div>
              <div className="mt-0.5 font-num tabular-nums text-[19px] font-bold text-brand-700">
                ¥ {item.claimAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="rounded-md inset-well px-3.5 py-2.5">
              <div className="text-[12px] font-medium text-ink-2">当前管辖与节点</div>
              <div className="mt-0.5 text-[14px] font-semibold text-brand-600">
                {item.status} · {item.district}
              </div>
            </div>
            <div className="rounded-md inset-well px-3.5 py-2.5">
              <div className="text-[12px] font-medium text-ink-2">建议下一步动作</div>
              <div className="mt-0.5 text-[13.5px] font-medium text-ink">
                {getNextStepText(item.status, isLeaderReadonly)}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Main 2-Column Bento Split: Left Main + Right Sticky 380px Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
        {/* LEFT MAIN COLUMN */}
        <div className="space-y-4 min-w-0">
          {/* Sticky Frosted Glass Section Anchor Bar with Spring layoutId */}
          <nav
            aria-label="卷宗快捷锚点"
            className="sticky top-[72px] z-20 flex items-center gap-1 rounded-lg glass-topbar border border-line-strong/80 p-1.5"
          >
            {[
              { id: 'info' as const, label: '基本信息与事实' },
              { id: 'evidence' as const, label: `多媒体证据（${item.evidences.length}）` },
              { id: 'doc' as const, label: '企业答辩与调解书' },
              { id: 'timeline' as const, label: `流转时间轴（${item.timeline.length}）` },
            ].map((tab) => {
              const isActive = activeAnchor === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => scrollToSection(tab.id)}
                  className={cn(
                    'relative rounded-sm px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-[150ms] whitespace-nowrap',
                    isActive
                      ? 'text-surface font-semibold'
                      : 'text-ink-2 hover:text-ink',
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`case-anchor-${anchorLayoutId}`}
                      transition={
                        prefersReduced
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 480, damping: 36 }
                      }
                      className="absolute inset-0 rounded-sm bg-ink shadow-2xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* 1. Case Metadata Bento Card */}
          <div id="sec-info" className="scroll-mt-32 bento-shell">
            <section className="bento-card p-5">
              <h2 className="text-[16px] font-semibold text-ink mb-4">案件卷宗基本信息</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[14px]">
                <div className="rounded-md inset-well px-3.5 py-2.5">
                  <dt className="text-[12px] text-ink-2">投诉人</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{item.complainantName}</dd>
                </div>
                <div className="rounded-md inset-well px-3.5 py-2.5">
                  <dt className="text-[12px] text-ink-2">联系电话（脱敏保护 · 审计授权）</dt>
                  <dd className="mt-0.5">
                    <MaskedText
                      masked={item.complainantPhoneMasked}
                      plain={item.complainantPhoneFull}
                    />
                  </dd>
                </div>
                <div className="rounded-md inset-well px-3.5 py-2.5">
                  <dt className="text-[12px] text-ink-2">被投诉企业 / 主体</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{item.respondentName}</dd>
                </div>
                <div className="rounded-md inset-well px-3.5 py-2.5">
                  <dt className="text-[12px] text-ink-2">主体类型与投诉分类</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {item.respondentType} · {item.category}
                  </dd>
                </div>
                <div className="rounded-md inset-well px-3.5 py-2.5">
                  <dt className="text-[12px] text-ink-2">当前管辖与承办人</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {item.district} · {item.assignee}
                  </dd>
                </div>
                <div className="rounded-md inset-well px-3.5 py-2.5">
                  <dt className="text-[12px] text-ink-2">建档与最近更新时间</dt>
                  <dd className="mt-0.5 text-ink font-num tabular-nums text-[13px]">
                    {item.createdAt} / {item.updatedAt}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-md border border-line bg-canvas/55 p-4">
                <h3 className="text-[13px] font-semibold text-brand-700 mb-1.5">事实经过与游客诉求详述</h3>
                <p className="text-[14px] text-ink leading-[1.7] max-w-[42em]">
                  {item.description}
                </p>
              </div>
            </section>
          </div>

          {/* 2. Multimedia Evidence 4:3 Bento Gallery + Lightbox */}
          <div id="sec-evidence" className="scroll-mt-32 bento-shell">
            <section className="bento-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-[16px] font-semibold text-ink">
                    证据链多媒体卷宗（<span className="font-num tabular-nums">{item.evidences.length}</span> 份）
                  </h2>
                  <p className="text-[12px] text-ink-2 mt-0.5">点击任意 4:3 凭证缩略图可调阅高清详情</p>
                </div>
                <span className="rounded-full inset-well px-2.5 py-1 text-[11.5px] font-mono-code text-ink-2">
                  EVIDENCE CHAIN
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {item.evidences.map((ev) => {
                  const artKind = resolveArtworkKind(`${ev.kind} ${ev.typeLabel} ${ev.title}`);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setLightboxEvidence(ev)}
                      className="group bento-card bento-card-hover flex flex-col overflow-hidden text-left"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle border-b border-line">
                        <div className="h-full w-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]">
                          <EvidenceIllustration kind={artKind} />
                        </div>
                        <span className="absolute top-2.5 left-2.5 rounded-xs bg-surface/92 backdrop-blur-md border border-surface/80 shadow-xs px-2 py-0.5 text-[12px] font-medium text-ink">
                          {ev.typeLabel}
                        </span>
                        <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-brand-900/85 backdrop-blur-md px-2.5 py-0.5 text-[11.5px] font-medium text-surface shadow-xs">
                          <Eye className="h-3 w-3" />
                          <span>核验</span>
                        </span>
                      </div>
                      <div className="p-3">
                        <div className="truncate text-[14px] font-semibold text-ink group-hover:text-brand-600">
                          {ev.title}
                        </div>
                        <div className="mt-1 text-[12px] text-ink-2 font-mono-code tabular-nums">
                          {ev.uploadedAt}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 3. Enterprise No-Login Response Link & Official Mediation Agreement */}
          <div id="sec-doc" className="scroll-mt-32 space-y-4">
            <div className="bento-shell">
              <section className="bento-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-brand-50 border border-brand-200 text-brand-600">
                      <Link2 className="h-4 w-4" />
                    </span>
                    <h2 className="text-[16px] font-semibold text-ink">被投诉企业免登录协查通道</h2>
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[12px] font-semibold border',
                      item.enterpriseResponded
                        ? 'bg-success-bg border-success-line text-success'
                        : 'bg-subtle border-line text-ink-2',
                    )}
                  >
                    {item.enterpriseResponded ? '已回传正式书面答辩' : '待企业通过专链应答'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 rounded-md inset-well px-3.5 py-2.5">
                  <code className="flex-1 truncate text-[13px] text-brand-900 font-mono-code tabular-nums">
                    {enterpriseLink}
                  </code>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCopyEnterpriseLink}
                    leftIcon={<Copy className="h-3.5 w-3.5 text-brand-600" />}
                  >
                    复制应答专链
                  </Button>
                </div>

                {item.enterpriseResponseSummary && (
                  <p className="mt-3 rounded-md border border-success-line bg-success-bg/75 px-3.5 py-2.5 text-[14px] text-ink">
                    {item.enterpriseResponseSummary}
                  </p>
                )}
              </section>
            </div>

            {/* A4 Watermarked Official Mediation Agreement Bento Card */}
            <div className="bento-shell">
              <section className="bento-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-teal-bg border border-teal-line text-teal">
                      <FileCheck2 className="h-4 w-4" />
                    </span>
                    <h2 className="text-[16px] font-semibold text-ink">旅游投诉调解协议书（电子公文预览）</h2>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[12.5px] font-medium text-ink-2">
                      签署状态：<strong className="text-ink">{item.mediation.signedStatus}</strong>
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDocPreviewOpen(true)}
                      leftIcon={<Printer className="h-3.5 w-3.5 text-brand-600" />}
                    >
                      A4 样张预览
                    </Button>
                  </div>
                </div>

                <div className="doc-watermark relative rounded-lg border border-line-strong bg-surface p-6 text-[14px] text-ink shadow-inner">
                  <div className="text-center border-b-2 border-danger/70 pb-3">
                    <div className="text-[17px] font-bold text-ink tracking-wide">
                      海州市旅游投诉调解协议书
                    </div>
                    <div className="mt-1 text-[12px] text-ink-2 font-mono-code tabular-nums">
                      文号：{item.mediation.docNo} · 演示样例 · 不构成法律意见
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-md inset-well p-3 text-[13.5px]">
                    <div>
                      <span className="text-ink-2">投诉人：</span>
                      <span className="font-semibold text-ink">{item.mediation.complainantName}</span>
                    </div>
                    <div>
                      <span className="text-ink-2">被投诉方：</span>
                      <span className="font-semibold text-ink">{item.mediation.respondentName}</span>
                    </div>
                  </div>
                  <p className="mt-3.5 text-ink max-w-[42em] leading-relaxed">
                    <span className="font-semibold text-ink-2">争议事实概要：</span>
                    {item.mediation.disputeSummary}
                  </p>
                  <ol className="mt-3 list-decimal pl-5 space-y-1.5 leading-relaxed max-w-[42em]">
                    {item.mediation.terms.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ol>
                  <div className="mt-5 pt-3 border-t border-line flex items-center justify-between text-[13px] text-ink-2">
                    <span className="font-num tabular-nums">
                      约定退赔总额：
                      <strong className="ml-1 text-[16px] text-success">
                        ¥{' '}
                        {item.mediation.refundAmount.toLocaleString('zh-CN', {
                          minimumFractionDigits: 2,
                        })}
                      </strong>
                    </span>
                    <span className="font-mono-code tabular-nums">
                      拟定日期：{item.mediation.createdAt}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* 4. Vertical Timeline Bento Card */}
          <div id="sec-timeline" className="scroll-mt-32 bento-shell">
            <section className="bento-card p-5">
              <h2 className="text-[16px] font-semibold text-ink mb-4">全链路办理流转时间轴</h2>
              <ol className="relative border-l-2 border-brand-200 ml-2.5 space-y-4">
                {item.timeline.map((ev, idx) => {
                  const isLatest = idx === item.timeline.length - 1;
                  return (
                    <li
                      key={ev.id}
                      className={cn(
                        'pl-5 relative transition-colors duration-200',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute -left-[7px] top-2.5 h-3 w-3 rounded-full border-2 border-surface',
                          isLatest
                            ? 'bg-brand-600 ring-4 ring-brand-100'
                            : ev.isSystem
                              ? 'bg-ink-3'
                              : 'bg-brand-500',
                        )}
                      />
                      <div
                        className={cn(
                          'rounded-md border px-3.5 py-2.5',
                          isLatest && statusHighlight
                            ? 'border-brand-400 bg-brand-50'
                            : 'border-line/85 bg-canvas/45',
                        )}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-center gap-2 text-[14px]">
                            <span className="font-semibold text-ink">{ev.action}</span>
                            <span className="text-[12.5px] font-medium text-brand-700">
                              {ev.actor}（{ev.role}）
                            </span>
                          </div>
                          <time className="font-mono-code tabular-nums text-[12px] text-ink-2">
                            {ev.timestamp}
                          </time>
                        </div>
                        <p className="mt-1 text-[13.5px] text-ink-2 leading-relaxed max-w-[42em]">
                          {ev.detail}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </div>

        {/* RIGHT STICKY 380px PANEL: AiSuggestionCard + Double-Bezel Action Studio */}
        <aside className="lg:sticky lg:top-[76px] space-y-4 min-w-0">
          <AiSuggestionCard
            assist={item.assist}
            actorName={actorName}
            readonly={isLeaderReadonly}
            onAccept={(suggestedDistrict) => {
              updateAssistState(item.id, 'accepted');
              handleDistrictChange(suggestedDistrict);
              pulseStatusChange();
              toast.success('已采纳 AI 建议，并同步管辖地');
            }}
            onModify={(note) => {
              updateAssistState(item.id, 'modified', note);
              pulseStatusChange();
              toast.success('已保存人工修订意见');
            }}
            onIgnore={() => {
              updateAssistState(item.id, 'ignored');
              pulseStatusChange();
              toast.info('已忽略该 AI 建议，按人工独立核查办理');
            }}
          />

          <div className="bento-shell">
            <section className="bento-card p-4">
              <h2 className="text-[15px] font-semibold text-ink mb-3">
                {isLeaderReadonly ? '督办领导批示（只读模式）' : '案件协同办理操作台'}
              </h2>

              {isLeaderReadonly ? (
                <div className="space-y-3">
                  <p className="text-[13px] text-ink-2 leading-relaxed">
                    当前身份为督办领导，不可直接变更案件状态；您可下达督办批示记入流转时间轴。
                  </p>
                  <textarea
                    rows={3}
                    value={remarkInput}
                    onChange={(e) => setRemarkInput(e.target.value)}
                    placeholder="输入督办批示内容，例如：请云山区文旅局今日内完成违法线索移送..."
                    className="w-full rounded-sm border border-line-strong px-3 py-2 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handlePostRemark}
                    leftIcon={<Send className="h-4 w-4" />}
                    className="w-full"
                  >
                    下达督办批示
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {item.status === '待受理' && (
                    <>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[13px] font-medium text-ink-2 mb-1">核定管辖地</label>
                          <Select.Root
                            value={selectedDistrict}
                            onValueChange={(v) => handleDistrictChange(v as District)}
                          >
                            <Select.Trigger className="flex h-9 w-full items-center justify-between rounded-sm btn-porcelain-secondary px-3 text-[14px] text-ink">
                              <Select.Value />
                              <Select.Icon>
                                <ChevronDown className="h-4 w-4 text-ink-2" />
                              </Select.Icon>
                            </Select.Trigger>
                            <Select.Portal>
                              <Select.Content className="z-50 overflow-hidden bento-shell">
                                <Select.Viewport className="bento-card p-1">
                                  {DISTRICTS.map((d) => (
                                    <Select.Item
                                      key={d}
                                      value={d}
                                      className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-1.5 text-[14px] text-ink outline-none hover:bg-subtle focus:bg-brand-50"
                                    >
                                      <Select.ItemText>{d}</Select.ItemText>
                                      <Select.ItemIndicator>
                                        <Check className="h-3.5 w-3.5 text-brand-600" />
                                      </Select.ItemIndicator>
                                    </Select.Item>
                                  ))}
                                </Select.Viewport>
                              </Select.Content>
                            </Select.Portal>
                          </Select.Root>
                        </div>

                        <div>
                          <label className="block text-[13px] font-medium text-ink-2 mb-1">分派承办员</label>
                          <Select.Root value={selectedAssignee} onValueChange={setSelectedAssignee}>
                            <Select.Trigger className="flex h-9 w-full items-center justify-between rounded-sm btn-porcelain-secondary px-3 text-[14px] text-ink">
                              <Select.Value />
                              <Select.Icon>
                                <ChevronDown className="h-4 w-4 text-ink-2" />
                              </Select.Icon>
                            </Select.Trigger>
                            <Select.Portal>
                              <Select.Content className="z-50 overflow-hidden bento-shell">
                                <Select.Viewport className="bento-card p-1">
                                  {ASSIGNEES[selectedDistrict].map((person) => (
                                    <Select.Item
                                      key={person}
                                      value={person}
                                      className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-1.5 text-[14px] text-ink outline-none hover:bg-subtle focus:bg-brand-50"
                                    >
                                      <Select.ItemText>{person}</Select.ItemText>
                                      <Select.ItemIndicator>
                                        <Check className="h-3.5 w-3.5 text-brand-600" />
                                      </Select.ItemIndicator>
                                    </Select.Item>
                                  ))}
                                </Select.Viewport>
                              </Select.Content>
                            </Select.Portal>
                          </Select.Root>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-1">
                        <Button variant="primary" size="md" onClick={handleAcceptAssign} className="w-full">
                          确认受理并分派
                        </Button>
                        <Button
                          variant="danger-outline"
                          size="md"
                          onClick={() => setDangerAction('reject')}
                          className="w-full"
                        >
                          不予受理
                        </Button>
                      </div>
                    </>
                  )}

                  {item.status === '处理中' && (
                    <div className="space-y-2.5">
                      <Button variant="primary" size="md" onClick={handleEnterMediation} className="w-full">
                        核查完毕 · 进入调解
                      </Button>

                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => {
                          toggleClockPause(item.id, '第三方鉴定/检测期间按规中止 60 日计时');
                          pulseStatusChange();
                          toast.info(item.clockPaused ? '已恢复 60 日办结计时' : '已中止 60 日办结计时');
                        }}
                        leftIcon={
                          item.clockPaused ? (
                            <PlayCircle className="h-4 w-4 text-success" />
                          ) : (
                            <PauseCircle className="h-4 w-4 text-ink-2" />
                          )
                        }
                        className="w-full"
                      >
                        {item.clockPaused ? '恢复办结计时' : '鉴定检测中止计时'}
                      </Button>

                      <Button
                        variant="danger-outline"
                        size="md"
                        onClick={() => setDangerAction('transfer')}
                        className="w-full"
                      >
                        涉嫌违法 · 转执法移送
                      </Button>
                    </div>
                  )}

                  {item.status === '调解中' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[13px] font-medium text-ink-2 mb-1">
                          拟定退赔金额（元）
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={refundInput}
                          onChange={(e) => setRefundInput(e.target.value)}
                          className="w-full h-9 rounded-sm border border-line-strong bg-surface px-3 text-[14px] text-ink font-num tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
                        />
                      </div>
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => setDangerAction('close')}
                        className="w-full"
                      >
                        达成调解并结案归档
                      </Button>
                      <Button
                        variant="danger-outline"
                        size="md"
                        onClick={() => setDangerAction('terminate')}
                        className="w-full"
                      >
                        终止调解并转执法
                      </Button>
                    </div>
                  )}

                  {(item.status === '已移送' || item.status === '已结案') && (
                    <div className="rounded-md inset-well p-3 text-[13px] text-ink-2 flex items-start gap-2">
                      <Clock className="h-4 w-4 shrink-0 mt-0.5 text-ink-2" />
                      <span>
                        本案当前状态为「{item.status}」，主流程已完结归档。您仍可在下方追加回访或复核记录。
                      </span>
                    </div>
                  )}

                  {/* Supplemental Timeline Remark */}
                  <div className="pt-3 border-t border-line space-y-2">
                    <label className="block text-[13px] font-medium text-ink-2">补充办理记录 / 回访备注</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={remarkInput}
                        onChange={(e) => setRemarkInput(e.target.value)}
                        placeholder="输入核查进展或沟通备忘..."
                        className="flex-1 h-9 rounded-sm border border-line-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-brand-600"
                      />
                      <Button variant="secondary" size="md" onClick={handlePostRemark}>
                        记录
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </aside>
      </div>

      {/* Evidence Lightbox Dialog */}
      <Dialog.Root
        open={Boolean(lightboxEvidence)}
        onOpenChange={(open) => !open && setLightboxEvidence(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[660px] -translate-x-1/2 -translate-y-1/2 bento-shell">
            <div className="bento-card p-5">
              {lightboxEvidence && (
                <>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <Dialog.Title className="text-[16px] font-semibold text-ink">
                        {lightboxEvidence.title}
                      </Dialog.Title>
                      <Dialog.Description className="text-[13px] text-ink-2 mt-0.5">
                        {lightboxEvidence.typeLabel} · 上传于 {lightboxEvidence.uploadedAt}
                      </Dialog.Description>
                    </div>
                    <Dialog.Close
                      aria-label="关闭预览"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 hover:bg-subtle"
                    >
                      <X className="h-4 w-4" />
                    </Dialog.Close>
                  </div>
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-line-strong">
                    <EvidenceIllustration
                      kind={resolveArtworkKind(
                        `${lightboxEvidence.kind} ${lightboxEvidence.typeLabel} ${lightboxEvidence.title}`,
                      )}
                    />
                  </div>
                  <p className="mt-3 rounded-md inset-well p-3 text-[14px] text-ink">
                    {lightboxEvidence.summary}
                  </p>
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Full A4 Mediation Agreement Preview Dialog */}
      <Dialog.Root open={docPreviewOpen} onOpenChange={setDocPreviewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-950/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[640px] max-h-[86vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 bento-shell">
            <div className="bento-card p-6">
              <div className="flex items-center justify-between mb-4">
                <Dialog.Title className="text-[16px] font-semibold text-ink">
                  调解协议书 A4 样张预览
                </Dialog.Title>
                <Dialog.Close
                  aria-label="关闭"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 hover:bg-subtle"
                >
                  <X className="h-4 w-4" />
                </Dialog.Close>
              </div>
              <div className="doc-watermark rounded-lg border border-line-strong bg-surface p-8 space-y-4 text-[14px] text-ink">
                <div className="text-center border-b-2 border-danger/70 pb-4">
                  <div className="text-[18px] font-bold">海州市旅游投诉调解协议书</div>
                  <div className="mt-1 text-[12px] text-ink-2 font-mono-code tabular-nums">
                    {item.mediation.docNo} · 演示样例 · 不构成法律意见
                  </div>
                </div>
                <div className="space-y-1.5 text-[14px]">
                  <div>投诉人：{item.mediation.complainantName}</div>
                  <div>被投诉方：{item.mediation.respondentName}</div>
                  <div>关联案件编号：{item.caseNo}</div>
                </div>
                <p className="leading-relaxed">
                  经海州市{item.district}文化和旅游局旅游投诉处理机构依法主持调解，双方就「
                  {item.mediation.disputeSummary}」自愿达成如下协议：
                </p>
                <ol className="list-decimal pl-5 space-y-2 leading-relaxed">
                  {item.mediation.terms.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ol>
                <div className="pt-6 grid grid-cols-2 gap-6 text-[14px] text-ink-2">
                  <div>投诉人签章：________________</div>
                  <div>被投诉方签章：________________</div>
                </div>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Mandatory-Reason Confirmation Dialog */}
      {dangerAction && (
        <ConfirmDialog
          open={Boolean(dangerAction)}
          onOpenChange={(open) => !open && setDangerAction(null)}
          title={dangerDialogConfig[dangerAction].title}
          description={dangerDialogConfig[dangerAction].description}
          confirmLabel={dangerDialogConfig[dangerAction].confirmLabel}
          danger={dangerDialogConfig[dangerAction].danger}
          requireReason
          onConfirm={handleConfirmDanger}
        />
      )}
    </div>
  );
}
