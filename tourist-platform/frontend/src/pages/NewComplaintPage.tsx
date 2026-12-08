import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Lock,
  Mic,
  Plus,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { EvidenceCard } from '../components/EvidenceCard';
import { MobileShell } from '../components/MobileShell';
import {
  ActionSheetSelect,
  AiFilledTag,
  BottomSheet,
} from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { DemoBadge } from '../components/ui/DemoBanner';
import {
  createComplaintCase,
  extractComplaintDraft,
} from '../services/complaintService';
import {
  createEvidenceFromKind,
  DEMO_SCENARIOS,
} from '../services/mockData';
import { useComplaintStore } from '../store/useComplaintStore';
import {
  ALL_CATEGORIES,
  ALL_DISTRICTS,
  type ComplaintCategory,
  type EvidenceKind,
  type HaizhouDistrict,
} from '../types/complaint';
import { cn } from '../utils/cn';
import {
  formatCurrency,
  formatDateTime,
  getDepartmentByDistrict,
  maskPhone,
} from '../utils/format';

const STEPS = [
  { id: 1 as const, label: '描述经过', remainMin: 3 },
  { id: 2 as const, label: '核对与举证', remainMin: 2 },
  { id: 3 as const, label: '确认提交', remainMin: 1 },
];

const VOICE_DEMO_TEXT =
  '我在海州区海州蓝湾观海大酒店订了两晚海景房，一共1360元，入住后窗外全是空调外机根本看不到海，找前台退差价680元被拒绝。';

const EVIDENCE_OPTIONS: { kind: EvidenceKind; label: string; hint: string }[] = [
  { kind: 'order', label: '订单截图', hint: 'OTA/平台订单详情与房型标注' },
  { kind: 'receipt', label: '支付凭证', hint: '付款水单、小票或转账截图' },
  { kind: 'photo', label: '现场照片', hint: '实际消费环境或问题对比实拍' },
  { kind: 'chat', label: '沟通记录', hint: '与商家/导游协商的微信或通话记录' },
];

const DISTRICT_OPTIONS = ALL_DISTRICTS.map((d) => ({
  value: d,
  label: d,
  hint: getDepartmentByDistrict(d).departmentName,
}));

const CATEGORY_OPTIONS = ALL_CATEGORIES.map((c) => ({
  value: c,
  label: c,
}));

export function NewComplaintPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const draft = useComplaintStore((s) => s.draft);
  const updateDraft = useComplaintStore((s) => s.updateDraft);
  const addDraftEvidence = useComplaintStore((s) => s.addDraftEvidence);
  const removeDraftEvidence = useComplaintStore((s) => s.removeDraftEvidence);
  const applyScenarioToDraft = useComplaintStore((s) => s.applyScenarioToDraft);
  const clearDraft = useComplaintStore((s) => s.clearDraft);
  const addCase = useComplaintStore((s) => s.addCase);

  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [editedFields, setEditedFields] = useState<Set<string>>(() => new Set());
  const [districtSheetOpen, setDistrictSheetOpen] = useState(false);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [evidenceSheetOpen, setEvidenceSheetOpen] = useState(false);
  const [privacySheetOpen, setPrivacySheetOpen] = useState(false);

  const voiceTimerRef = useRef<number | null>(null);
  const titleRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    return () => {
      if (voiceTimerRef.current) {
        window.clearTimeout(voiceTimerRef.current);
      }
    };
  }, []);

  // Auto-grow title textarea so long AI-extracted titles never clip horizontally
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(48, el.scrollHeight)}px`;
  }, [draft.title, draft.step, extracting]);

  const markEdited = (field: string) => {
    setEditedFields((prev) => {
      if (prev.has(field)) return prev;
      const next = new Set(prev);
      next.add(field);
      return next;
    });
  };

  const hasAiTag = (field: string) =>
    draft.extractedFields.includes(field) && !editedFields.has(field);

  const stopVoiceRecording = (appendTranscript: boolean) => {
    if (voiceTimerRef.current) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setRecording(false);
    if (appendTranscript) {
      const nextText = draft.narrative.trim()
        ? `${draft.narrative.trim()}\n${VOICE_DEMO_TEXT}`
        : VOICE_DEMO_TEXT;
      updateDraft({ narrative: nextText });
      toast.success('已完成模拟语音转文字，可直接修改');
    }
  };

  const handleToggleVoice = () => {
    if (recording) {
      stopVoiceRecording(true);
      return;
    }
    setRecording(true);
    voiceTimerRef.current = window.setTimeout(() => {
      stopVoiceRecording(true);
    }, 2200);
  };

  const handleStep1Next = async () => {
    if (draft.narrative.trim().length < 10) {
      toast.error('请至少输入 10 个字说明投诉经过，或点击下方示例快速体验');
      return;
    }
    setExtracting(true);
    setEditedFields(new Set());
    updateDraft({ step: 2 });
    try {
      const result = await extractComplaintDraft(draft.narrative);
      updateDraft({
        step: 2,
        title: draft.title.trim() ? draft.title : result.title,
        category: result.category,
        district: result.district,
        respondentName: draft.respondentName.trim()
          ? draft.respondentName
          : result.respondentName,
        incidentDate: draft.incidentDate || result.incidentDate,
        claimAmount: draft.claimAmount || result.claimAmount,
        demands: draft.demands.trim() ? draft.demands : result.demands,
        extractedFields: result.extractedFields,
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleStep2Next = () => {
    if (!draft.title.trim()) {
      toast.error('请填写投诉事项标题');
      return;
    }
    if (!draft.respondentName.trim()) {
      toast.error('请填写涉及的商家或单位名称');
      return;
    }
    if (!draft.complainantName.trim()) {
      toast.error('请填写您的姓名或称呼');
      return;
    }
    if (draft.complainantPhone.replace(/\D/g, '').length < 7) {
      toast.error('请填写有效的联系手机号，便于接收办理进度');
      return;
    }
    updateDraft({ step: 3 });
  };

  const handleSubmit = async () => {
    if (!draft.consentChecked) {
      toast.error('请先勾选确认所填信息真实及隐私授权说明');
      return;
    }
    setSubmitting(true);
    try {
      const newCase = await createComplaintCase(draft);
      addCase(newCase);
      clearDraft();
      toast.success('投诉已提交');
      navigate(`/complaint/success/${newCase.id}`, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddEvidence = (kind: EvidenceKind) => {
    addDraftEvidence(createEvidenceFromKind(kind, formatDateTime()));
    setEvidenceSheetOpen(false);
    toast.success('已添加模拟凭证');
  };

  const handleClearDraft = () => {
    clearDraft();
    setEditedFields(new Set());
    toast.success('草稿已清空');
  };

  const deptPreview = getDepartmentByDistrict(draft.district);
  const currentStepMeta = STEPS.find((s) => s.id === draft.step) ?? STEPS[0];

  const bottomBar = (
    <div className="flex items-center gap-3">
      {draft.step > 1 && (
        <Button
          variant="secondary"
          size="lg"
          onClick={() => updateDraft({ step: (draft.step - 1) as 1 | 2 })}
          disabled={extracting || submitting}
          className="shrink-0 px-5"
        >
          上一步
        </Button>
      )}
      {draft.step === 1 && (
        <Button
          variant="primary"
          size="lg"
          onClick={handleStep1Next}
          loading={extracting}
          className="w-full"
        >
          下一步：核对信息
        </Button>
      )}
      {draft.step === 2 && (
        <Button
          variant="primary"
          size="lg"
          onClick={handleStep2Next}
          disabled={extracting}
          className="flex-1 shrink min-w-0"
        >
          下一步：确认提交
        </Button>
      )}
      {draft.step === 3 && (
        <Button
          variant="primary"
          size="lg"
          onClick={handleSubmit}
          loading={submitting}
          disabled={!draft.consentChecked}
          className="flex-1 shrink min-w-0"
        >
          确认并提交投诉
        </Button>
      )}
    </div>
  );

  return (
    <MobileShell
      title="我要投诉"
      showBack
      backTo="/"
      headerRight={
        draft.updatedAt ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearDraft}
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            清空草稿
          </Button>
        ) : null
      }
      bottomBar={bottomBar}
    >
      {/* Stepper in Double-Bezel Bento Pill with animated scaleX bar */}
      <nav aria-label="投诉步骤" className="mb-5 bento-shell">
        <div className="bento-card p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[12px] text-ink-2">
          <span>
            第 <strong className="font-num font-semibold text-ink">{draft.step}</strong> / 3 步
          </span>
          <span className="font-num tabular-nums">
            预计剩余约 {currentStepMeta.remainMin} 分钟
          </span>
        </div>

        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((item) => {
            const done = draft.step > item.id;
            const current = draft.step === item.id;
            return (
              <li key={item.id} className="space-y-1.5">
                <div className="relative h-1.5 overflow-hidden rounded-full bg-line">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: done || current ? 1 : 0 }}
                    transition={{
                      duration: prefersReduced ? 0.01 : 0.24,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-full origin-left rounded-full bg-brand-600"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[12px] font-medium font-num tabular-nums',
                      done
                        ? 'bg-brand-600 text-surface'
                        : current
                          ? 'bg-brand-50 text-brand-600 border border-brand-200'
                          : 'bg-subtle text-ink-2',
                    )}
                  >
                    {done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : item.id}
                  </span>
                  <span
                    className={cn(
                      'truncate text-[13px]',
                      current ? 'font-semibold text-ink' : 'text-ink-2',
                    )}
                  >
                    {item.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
        </div>
      </nav>

      {/* STEP 1: 描述经过 */}
      {draft.step === 1 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-[18px] font-semibold text-ink">请简述事情经过</h2>
            <p className="mt-1 text-[15px] leading-[1.7] text-ink-2">
              写明商家名称、发生时间、遇到的问题和您的诉求，下一步会自动帮您整理成表单，所有字段均可修改。
            </p>
          </div>

          <div className="bento-shell">
            <div className="bento-card p-3.5 space-y-2">
              <textarea
                rows={6}
                value={draft.narrative}
                onChange={(e) => updateDraft({ narrative: e.target.value })}
                placeholder="例如：我在海州区某酒店预订了海景房，入住后与宣传不符，协商退差价被拒……"
                className="w-full resize-none rounded-md inset-well p-3.5 text-[16px] leading-[1.7] text-ink transition-colors duration-[150ms] focus:border-brand-600 focus:bg-surface focus:outline-none"
              />

              <div className="flex items-center justify-between px-0.5 text-[13px] text-ink-2">
                <span>
                  {draft.updatedAt ? '草稿已自动保存' : '支持随时离开，草稿自动保留'}
                </span>
                <span className="font-num tabular-nums">{draft.narrative.length} 字</span>
              </div>
            </div>
          </div>

          {/* Simulated voice input Bento card */}
          <div className="bento-shell">
          <div className="bento-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[15px] font-medium text-ink">
                  <span>语音口述转文字</span>
                  <DemoBadge />
                </div>
                <p className="mt-0.5 text-[13px] text-ink-2">
                  {recording
                    ? '正在识别语音内容，再次点击可立即结束…'
                    : '不方便打字时，可点击模拟语音录入经过'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleToggleVoice}
                aria-label={recording ? '停止模拟语音录入' : '开始模拟语音录入'}
                className={cn(
                  'inline-flex h-11 min-h-[44px] shrink-0 items-center gap-1.5 rounded-md border px-4 text-[14px] font-medium transition-colors duration-[140ms] active:scale-[0.98]',
                  recording
                    ? 'border-danger-line bg-danger-bg text-danger'
                    : 'border-brand-200 bg-brand-50 text-brand-600 hover:bg-brand-100',
                )}
              >
                {recording ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>停止</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>语音输入</span>
                  </>
                )}
              </button>
            </div>

            {recording && (
              <div
                aria-hidden="true"
                className="mt-3 flex h-7 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-4"
              >
                {[0, 120, 240, 80, 300, 160, 40, 220, 100].map((delay, idx) => (
                  <span
                    key={idx}
                    style={{ animationDelay: `${delay}ms` }}
                    className="voice-bar h-5 w-1 rounded-full bg-brand-600"
                  />
                ))}
              </div>
            )}
          </div>
          </div>

          {/* Quick demo scenario chips (>= 44px height) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-medium text-ink-2">快速填入示例描述</span>
              <DemoBadge />
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    applyScenarioToDraft(sc);
                    setEditedFields(new Set());
                    toast.success(`已填入：${sc.label}`);
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-md border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink transition-colors duration-[140ms] hover:border-brand-600 hover:bg-brand-50 hover:text-brand-600 active:scale-[0.98]"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: 核对与举证 */}
      {draft.step === 2 && (
        <div className="space-y-5">
          {extracting ? (
            <div className="space-y-4 py-2" aria-busy="true" aria-label="正在整理表单信息">
              <div className="flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-3 text-[14px] text-brand-600">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>正在分析投诉内容…</span>
              </div>
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="space-y-2">
                  <div className="h-4 w-24 animate-pulse rounded bg-line" />
                  <div className="h-12 w-full animate-pulse rounded-lg bg-subtle" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Spec §6.1 AI identification banner */}
              <div className="flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-3 text-[14px] text-ink">
                <Sparkles className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-brand-600">AI 建议 · 需人工确认</strong>
                  <span className="text-ink-2"> — 已自动整理关键项，请核对</span>
                </span>
              </div>

              {/* Complaint info fields */}
              <section className="space-y-4">
                <div>
                  <label
                    htmlFor="field-title"
                    className="mb-1.5 flex items-center justify-between gap-2 text-[14px] font-medium text-ink"
                  >
                    <span>投诉事项 *</span>
                    {hasAiTag('title') && <AiFilledTag />}
                  </label>
                  <textarea
                    ref={titleRef}
                    id="field-title"
                    rows={2}
                    value={draft.title}
                    onChange={(e) => {
                      markEdited('title');
                      updateDraft({ title: e.target.value });
                    }}
                    placeholder="请简要概括投诉问题"
                    className="w-full resize-none overflow-hidden rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-[16px] leading-6 focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-respondent"
                    className="mb-1.5 flex items-center justify-between gap-2 text-[14px] font-medium text-ink"
                  >
                    <span>涉及商家 / 单位 *</span>
                    {hasAiTag('respondentName') && <AiFilledTag />}
                  </label>
                  <input
                    id="field-respondent"
                    type="text"
                    value={draft.respondentName}
                    onChange={(e) => {
                      markEdited('respondentName');
                      updateDraft({ respondentName: e.target.value });
                    }}
                    placeholder="例如：海州蓝湾观海大酒店"
                    className="h-12 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-[16px] focus:border-brand-600 focus:outline-none"
                  />
                </div>

                {/* District & Category open BottomSheet ActionSheetSelect */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-1 text-[14px] font-medium text-ink">
                      <span>发生区域</span>
                      {hasAiTag('district') && <AiFilledTag />}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDistrictSheetOpen(true)}
                      className="flex h-12 w-full items-center justify-between rounded-lg border border-line-strong bg-surface px-3.5 text-left text-[16px] text-ink transition-colors duration-[140ms] hover:border-brand-600"
                    >
                      <span className="truncate">{draft.district}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-ink-2" />
                    </button>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-1 text-[14px] font-medium text-ink">
                      <span>问题类型</span>
                      {hasAiTag('category') && <AiFilledTag />}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCategorySheetOpen(true)}
                      className="flex h-12 w-full items-center justify-between rounded-lg border border-line-strong bg-surface px-3.5 text-left text-[16px] text-ink transition-colors duration-[140ms] hover:border-brand-600"
                    >
                      <span className="truncate">{draft.category}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-ink-2" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="field-amount"
                      className="mb-1.5 block text-[14px] font-medium text-ink"
                    >
                      涉及金额（元）
                    </label>
                    <input
                      id="field-amount"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={draft.claimAmount}
                      onChange={(e) => {
                        markEdited('claimAmount');
                        updateDraft({ claimAmount: e.target.value });
                      }}
                      placeholder="选填"
                      className="font-num tabular-nums h-12 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-[16px] focus:border-brand-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-date"
                      className="mb-1.5 block text-[14px] font-medium text-ink"
                    >
                      发生日期
                    </label>
                    <input
                      id="field-date"
                      type="date"
                      value={draft.incidentDate}
                      onChange={(e) => {
                        markEdited('incidentDate');
                        updateDraft({ incidentDate: e.target.value });
                      }}
                      className="font-num tabular-nums h-12 w-full rounded-lg border border-line-strong bg-surface px-3 text-[16px] focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="field-demands"
                    className="mb-1.5 flex items-center justify-between gap-2 text-[14px] font-medium text-ink"
                  >
                    <span>您的主要诉求</span>
                    {hasAiTag('demands') && <AiFilledTag />}
                  </label>
                  <textarea
                    id="field-demands"
                    rows={3}
                    value={draft.demands}
                    onChange={(e) => {
                      markEdited('demands');
                      updateDraft({ demands: e.target.value });
                    }}
                    placeholder="例如：退还差价、全额退票、督促整改等"
                    className="w-full resize-none rounded-lg border border-line-strong bg-surface p-3.5 text-[16px] leading-6 focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </section>

              {/* Privacy split section */}
              <div className="bento-shell">
              <section className="bento-card space-y-3.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                    <Lock className="h-4 w-4 text-brand-600" />
                    <span>个人联系信息</span>
                  </div>
                  <span className="text-[12px] text-ink-2">仅受理部门可见</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label
                      htmlFor="field-name"
                      className="mb-1 block text-[14px] font-medium text-ink"
                    >
                      您的姓名或称呼 *
                    </label>
                    <input
                      id="field-name"
                      type="text"
                      value={draft.complainantName}
                      onChange={(e) =>
                        updateDraft({ complainantName: e.target.value })
                      }
                      placeholder="例如：林女士"
                      className="h-12 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-[16px] focus:border-brand-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-phone"
                      className="mb-1 block text-[14px] font-medium text-ink"
                    >
                      联系手机号 *
                    </label>
                    <input
                      id="field-phone"
                      type="tel"
                      inputMode="numeric"
                      value={draft.complainantPhone}
                      onChange={(e) =>
                        updateDraft({ complainantPhone: e.target.value })
                      }
                      placeholder="用于接收受理与调解进度短信"
                      className="font-num tabular-nums h-12 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-[16px] focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>
              </section>
              </div>

              {/* 3-column 4:3 evidence tile grid + dashed add-material tile */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-ink">
                    相关凭证材料（{draft.evidences.length} 份）
                  </h3>
                  <DemoBadge label="演示模拟上传" />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {draft.evidences.map((ev) => (
                    <EvidenceCard
                      key={ev.id}
                      item={ev}
                      compact
                      onRemove={removeDraftEvidence}
                    />
                  ))}

                  <button
                    type="button"
                    onClick={() => setEvidenceSheetOpen(true)}
                    className="flex min-h-[108px] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong dot-matrix-well p-2 text-center text-brand-600 transition-colors duration-[150ms] hover:border-brand-600 hover:bg-brand-50 active:scale-[0.98]"
                  >
                    <Plus className="h-6 w-6" strokeWidth={2} />
                    <span className="text-[13px] font-semibold">添加材料</span>
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* STEP 3: 确认提交 */}
      {draft.step === 3 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-[18px] font-semibold text-ink">请核对投诉信息</h2>
            <p className="mt-1 text-[15px] leading-[1.7] text-ink-2">
              提交后将自动分派至对应区域文旅部门，您可在“查询办理进度”中随时跟进。
            </p>
          </div>

          <div className="bento-shell">
            <div className="bento-card p-4">
              <div className="text-[13px] font-semibold text-brand-700">预计由哪个部门处理</div>
              <div className="mt-1 text-[16px] font-semibold text-ink">
                {deptPreview.departmentName}
              </div>
              <p className="mt-1 text-[14px] leading-6 text-ink-2">
                {deptPreview.departmentReason}
              </p>
            </div>
          </div>

          <div className="bento-shell">
          <dl className="bento-card divide-y divide-line px-4">
            <div className="py-3">
              <dt className="text-[13px] text-ink-2">投诉事项</dt>
              <dd className="mt-0.5 text-[16px] font-medium text-ink">
                {draft.title}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3 py-3">
              <div>
                <dt className="text-[13px] text-ink-2">涉及商家</dt>
                <dd className="mt-0.5 text-[14px] text-ink">
                  {draft.respondentName}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-2">涉及金额</dt>
                <dd className="font-num tabular-nums mt-0.5 text-[14px] font-semibold text-ink">
                  {formatCurrency(parseFloat(draft.claimAmount))}
                </dd>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 py-3">
              <div>
                <dt className="text-[13px] text-ink-2">发生区域与类型</dt>
                <dd className="mt-0.5 text-[14px] text-ink">
                  {draft.district} · {draft.category}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-2">凭证材料</dt>
                <dd className="font-num tabular-nums mt-0.5 text-[14px] text-ink">
                  已附 {draft.evidences.length} 份
                </dd>
              </div>
            </div>
            <div className="py-3">
              <dt className="text-[13px] text-ink-2">主要诉求</dt>
              <dd className="mt-0.5 text-[14px] leading-6 text-ink">
                {draft.demands || '协助调解处理'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-[13px] text-ink-2">
                联系人（仅受理部门可见）
              </dt>
              <dd className="font-num tabular-nums mt-0.5 text-[14px] text-ink">
                {draft.complainantName} · {maskPhone(draft.complainantPhone)}
              </dd>
            </div>
          </dl>
          </div>

          {/* Privacy & authenticity consent with 44x44 checkbox hit box */}
          <div className="bento-shell">
          <div className="bento-card p-3.5">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-2">
              <span className="inline-flex h-11 w-11 -ml-2 -mt-1 shrink-0 items-center justify-center">
                <input
                  type="checkbox"
                  checked={draft.consentChecked}
                  onChange={(e) =>
                    updateDraft({ consentChecked: e.target.checked })
                  }
                  className="h-5 w-5 accent-brand-600"
                />
              </span>
              <span className="text-[14px] leading-6 text-ink pt-1">
                我确认所填情况属实，同意文旅主管部门为办理本案之必要核实相关订单与联系涉事企业，并知悉本平台为演示模拟环境。
              </span>
            </label>
            <div className="pl-9">
              <button
                type="button"
                onClick={() => setPrivacySheetOpen(true)}
                className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-brand-600 hover:underline"
              >
                查看《投诉信息核验与隐私授权说明》全文
              </button>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ActionSheets */}
      <ActionSheetSelect
        open={districtSheetOpen}
        onOpenChange={setDistrictSheetOpen}
        title="选择发生区域"
        options={DISTRICT_OPTIONS}
        value={draft.district}
        onSelect={(v: HaizhouDistrict) => {
          markEdited('district');
          updateDraft({ district: v });
        }}
      />

      <ActionSheetSelect
        open={categorySheetOpen}
        onOpenChange={setCategorySheetOpen}
        title="选择问题类型"
        options={CATEGORY_OPTIONS}
        value={draft.category}
        onSelect={(v: ComplaintCategory) => {
          markEdited('category');
          updateDraft({ category: v });
        }}
      />

      <BottomSheet
        open={evidenceSheetOpen}
        onOpenChange={setEvidenceSheetOpen}
        title="选择要添加的模拟凭证"
        description="点击下方材料类型将生成一份演示样例凭证"
      >
        <div className="divide-y divide-line">
          {EVIDENCE_OPTIONS.map((opt) => (
            <button
              key={opt.kind}
              type="button"
              onClick={() => handleAddEvidence(opt.kind)}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-2 py-2.5 text-left transition-colors duration-[140ms] hover:bg-canvas"
            >
              <div>
                <div className="text-[16px] font-medium text-ink">{opt.label}</div>
                <div className="text-[13px] text-ink-2">{opt.hint}</div>
              </div>
              <Plus className="h-5 w-5 shrink-0 text-brand-600" />
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet
        open={privacySheetOpen}
        onOpenChange={setPrivacySheetOpen}
        title="投诉信息核验与隐私授权说明"
      >
        <div className="space-y-3 text-[14px] leading-[1.7] text-ink-2">
          <p>
            1. 为核实旅游纠纷事实与联系处理进展，海州市文化和旅游主管部门将依据《旅游投诉处理办法》收集您填写的姓名、联系方式、订单及凭证信息。
          </p>
          <p>
            2. 您的个人手机号及身份证件信息在面向涉事企业协同核查与公示界面默认做脱敏处理，仅本案授权受理与调解人员因履职需要可审计调阅明文。
          </p>
          <p>
            3. 当前系统为毕业设计/竞赛演示环境，所有数据均保存在本地浏览器模拟状态中，不向任何真实外部机构发送请求。
          </p>
        </div>
      </BottomSheet>
    </MobileShell>
  );
}
