import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Mic,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { EvidenceCard } from '../components/EvidenceCard';
import { MobileShell } from '../components/MobileShell';
import { PrimaryButton, SecondaryButton } from '../components/PrimaryButton';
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
  { id: 1 as const, label: '描述经过' },
  { id: 2 as const, label: '核对与举证' },
  { id: 3 as const, label: '确认提交' },
];

const VOICE_DEMO_TEXT =
  '我在海州区海州蓝湾观海大酒店订了两晚海景房，一共1360元，入住后窗外全是空调外机根本看不到海，找前台退差价680元被拒绝。';

const EVIDENCE_OPTIONS: { kind: EvidenceKind; label: string }[] = [
  { kind: 'order', label: '订单截图' },
  { kind: 'receipt', label: '支付凭证' },
  { kind: 'photo', label: '现场照片' },
  { kind: 'chat', label: '沟通记录' },
];

export function NewComplaintPage() {
  const navigate = useNavigate();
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
  const voiceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (voiceTimerRef.current) {
        window.clearTimeout(voiceTimerRef.current);
      }
    };
  }, []);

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
    toast.success('已添加模拟凭证');
  };

  const handleClearDraft = () => {
    clearDraft();
    toast.success('草稿已清空');
  };

  const deptPreview = getDepartmentByDistrict(draft.district);

  const bottomBar = (
    <div className="flex items-center gap-3">
      {draft.step > 1 && (
        <SecondaryButton
          onClick={() => updateDraft({ step: (draft.step - 1) as 1 | 2 })}
          disabled={extracting || submitting}
          className="h-12 shrink-0 px-5"
        >
          上一步
        </SecondaryButton>
      )}
      {draft.step === 1 && (
        <PrimaryButton onClick={handleStep1Next} loading={extracting}>
          下一步：核对信息
        </PrimaryButton>
      )}
      {draft.step === 2 && (
        <PrimaryButton onClick={handleStep2Next} disabled={extracting}>
          下一步：确认提交
        </PrimaryButton>
      )}
      {draft.step === 3 && (
        <PrimaryButton
          onClick={handleSubmit}
          loading={submitting}
          loadingText="正在提交…"
          disabled={!draft.consentChecked}
        >
          确认并提交投诉
        </PrimaryButton>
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
          <button
            type="button"
            onClick={handleClearDraft}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-[12px] text-[#5F6368] hover:bg-[#F1F3F4]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>清空草稿</span>
          </button>
        ) : null
      }
      bottomBar={bottomBar}
    >
      {/* Clean 3-step progress bar */}
      <nav aria-label="投诉步骤" className="mb-5">
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((item) => {
            const done = draft.step > item.id;
            const current = draft.step === item.id;
            return (
              <li key={item.id} className="space-y-1.5">
                <div
                  className={cn(
                    'h-1 rounded-full transition-colors',
                    done || current ? 'bg-[#1A73E8]' : 'bg-[#E8EAED]',
                  )}
                />
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium tabular-nums',
                      done
                        ? 'bg-[#1A73E8] text-white'
                        : current
                          ? 'bg-[#E8F0FE] text-[#1A73E8]'
                          : 'bg-[#F1F3F4] text-[#5F6368]',
                    )}
                  >
                    {done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : item.id}
                  </span>
                  <span
                    className={cn(
                      'truncate text-[13px]',
                      current
                        ? 'font-medium text-[#202124]'
                        : 'text-[#5F6368]',
                    )}
                  >
                    {item.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* STEP 1: 描述经过 */}
      {draft.step === 1 && (
        <div className="space-y-5">
          <div>
            <h2 className="text-[18px] font-medium text-[#202124]">
              请简述事情经过
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-[#5F6368]">
              写明商家名称、发生时间、遇到的问题和您的诉求，下一步会自动帮您整理成表单，所有字段均可修改。
            </p>
          </div>

          <div className="space-y-2">
            <textarea
              rows={6}
              value={draft.narrative}
              onChange={(e) => updateDraft({ narrative: e.target.value })}
              placeholder="例如：我在海州区某酒店预订了海景房，入住后与宣传不符，协商退差价被拒……"
              className="w-full resize-none rounded-2xl border border-[#DADCE0] bg-white p-4 text-[16px] leading-7 text-[#202124] transition-colors focus:border-[#1A73E8] focus:outline-none"
            />

            <div className="flex items-center justify-between text-[12px] text-[#5F6368]">
              <span>
                {draft.updatedAt ? '草稿已自动保存' : '支持随时离开，草稿自动保留'}
              </span>
              <span className="tabular-nums">{draft.narrative.length} 字</span>
            </div>
          </div>

          {/* Simulated voice input with subtle waveform */}
          <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[14px] font-medium text-[#202124]">
                  <span>语音口述转文字</span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-normal text-[#5F6368]">
                    演示模拟
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[#5F6368]">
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
                  'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-colors',
                  recording
                    ? 'bg-[#FCE8E6] text-[#C5221F]'
                    : 'bg-[#E8F0FE] text-[#1A73E8] hover:bg-[#D3E3FD]',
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
                className="mt-3 flex h-7 items-center justify-center gap-1.5 rounded-xl bg-white px-4"
              >
                {[0, 120, 240, 80, 300, 160, 40, 220, 100].map((delay, idx) => (
                  <span
                    key={idx}
                    style={{ animationDelay: `${delay}ms` }}
                    className="voice-bar h-5 w-1 rounded-full bg-[#1A73E8]"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Quick demo scenario chips */}
          <div className="space-y-2">
            <div className="text-[13px] font-medium text-[#5F6368]">
              快速填入示例描述
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    applyScenarioToDraft(sc);
                    toast.success(`已填入：${sc.label}`);
                  }}
                  className="inline-flex min-h-[38px] items-center rounded-full border border-[#DADCE0] bg-white px-3.5 text-[13px] text-[#202124] transition-colors hover:border-[#1A73E8] hover:bg-[#E8F0FE] hover:text-[#1A73E8]"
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
              <div className="rounded-xl bg-[#E8F0FE] px-3.5 py-2.5 text-[13px] text-[#1A73E8]">
                正在根据您的描述整理表单字段…
              </div>
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="space-y-2">
                  <div className="h-4 w-24 animate-pulse rounded bg-[#E8EAED]" />
                  <div className="h-12 w-full animate-pulse rounded-xl bg-[#F1F3F4]" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Quiet prefill notice - zero AI slop */}
              <div className="flex items-center justify-between rounded-xl bg-[#E8F0FE] px-3.5 py-2.5 text-[13px] text-[#1A73E8]">
                <span>系统辅助识别 · 可直接修改</span>
                <span className="text-[12px] text-[#5F6368]">
                  已自动整理关键项
                </span>
              </div>

              {/* Complaint info fields */}
              <section className="space-y-4">
                <div>
                  <label
                    htmlFor="field-title"
                    className="mb-1.5 flex items-center justify-between text-[14px] font-medium text-[#202124]"
                  >
                    <span>投诉事项 *</span>
                    {draft.extractedFields.includes('title') && (
                      <span className="text-[12px] font-normal text-[#5F6368]">
                        系统辅助识别
                      </span>
                    )}
                  </label>
                  <input
                    id="field-title"
                    type="text"
                    value={draft.title}
                    onChange={(e) => updateDraft({ title: e.target.value })}
                    placeholder="请简要概括投诉问题"
                    className="h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-respondent"
                    className="mb-1.5 flex items-center justify-between text-[14px] font-medium text-[#202124]"
                  >
                    <span>涉及商家 / 单位 *</span>
                    {draft.extractedFields.includes('respondentName') && (
                      <span className="text-[12px] font-normal text-[#5F6368]">
                        系统辅助识别
                      </span>
                    )}
                  </label>
                  <input
                    id="field-respondent"
                    type="text"
                    value={draft.respondentName}
                    onChange={(e) =>
                      updateDraft({ respondentName: e.target.value })
                    }
                    placeholder="例如：海州蓝湾观海大酒店"
                    className="h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="field-district"
                      className="mb-1.5 block text-[14px] font-medium text-[#202124]"
                    >
                      发生区域
                    </label>
                    <select
                      id="field-district"
                      value={draft.district}
                      onChange={(e) =>
                        updateDraft({
                          district: e.target.value as HaizhouDistrict,
                        })
                      }
                      className="h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                    >
                      {ALL_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-category"
                      className="mb-1.5 block text-[14px] font-medium text-[#202124]"
                    >
                      问题类型
                    </label>
                    <select
                      id="field-category"
                      value={draft.category}
                      onChange={(e) =>
                        updateDraft({
                          category: e.target.value as ComplaintCategory,
                        })
                      }
                      className="h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                    >
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="field-amount"
                      className="mb-1.5 block text-[14px] font-medium text-[#202124]"
                    >
                      涉及金额（元）
                    </label>
                    <input
                      id="field-amount"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={draft.claimAmount}
                      onChange={(e) =>
                        updateDraft({ claimAmount: e.target.value })
                      }
                      placeholder="选填"
                      className="tabular-nums h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-date"
                      className="mb-1.5 block text-[14px] font-medium text-[#202124]"
                    >
                      发生日期
                    </label>
                    <input
                      id="field-date"
                      type="date"
                      value={draft.incidentDate}
                      onChange={(e) =>
                        updateDraft({ incidentDate: e.target.value })
                      }
                      className="tabular-nums h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="field-demands"
                    className="mb-1.5 block text-[14px] font-medium text-[#202124]"
                  >
                    您的主要诉求
                  </label>
                  <textarea
                    id="field-demands"
                    rows={3}
                    value={draft.demands}
                    onChange={(e) => updateDraft({ demands: e.target.value })}
                    placeholder="例如：退还差价、全额退票、督促整改等"
                    className="w-full resize-none rounded-xl border border-[#DADCE0] bg-white p-3.5 text-[16px] leading-6 focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>
              </section>

              {/* Privacy split section: 仅受理部门可见 */}
              <section className="space-y-3.5 rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[14px] font-medium text-[#202124]">
                    <Lock className="h-4 w-4 text-[#1A73E8]" />
                    <span>个人联系信息</span>
                  </div>
                  <span className="text-[12px] text-[#5F6368]">
                    仅受理部门可见
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label
                      htmlFor="field-name"
                      className="mb-1 block text-[13px] font-medium text-[#202124]"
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
                      className="h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-phone"
                      className="mb-1 block text-[13px] font-medium text-[#202124]"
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
                      className="tabular-nums h-12 w-full rounded-xl border border-[#DADCE0] bg-white px-3.5 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              {/* 4:3 mock evidence cards */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-medium text-[#202124]">
                    相关凭证材料（{draft.evidences.length} 份）
                  </h3>
                  <span className="text-[12px] text-[#5F6368]">演示模拟上传</span>
                </div>

                {draft.evidences.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {draft.evidences.map((ev) => (
                      <EvidenceCard
                        key={ev.id}
                        item={ev}
                        onRemove={removeDraftEvidence}
                      />
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {EVIDENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      onClick={() => handleAddEvidence(opt.kind)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3.5 text-[13px] font-medium text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>添加{opt.label}</span>
                    </button>
                  ))}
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
            <h2 className="text-[18px] font-medium text-[#202124]">
              请核对投诉信息
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-[#5F6368]">
              提交后将自动分派至对应区域文旅部门，您可在“查询办理进度”中随时跟进。
            </p>
          </div>

          {/* Plain-language routing preview */}
          <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4">
            <div className="text-[12px] text-[#5F6368]">预计由哪个部门处理</div>
            <div className="mt-1 text-[15px] font-medium text-[#202124]">
              {deptPreview.departmentName}
            </div>
            <p className="mt-1 text-[13px] leading-5 text-[#5F6368]">
              {deptPreview.departmentReason}
            </p>
          </div>

          {/* Summary review card */}
          <dl className="divide-y divide-[#E8EAED] rounded-2xl border border-[#DADCE0] bg-white px-4">
            <div className="py-3">
              <dt className="text-[12px] text-[#5F6368]">投诉事项</dt>
              <dd className="mt-0.5 text-[15px] font-medium text-[#202124]">
                {draft.title}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3 py-3">
              <div>
                <dt className="text-[12px] text-[#5F6368]">涉及商家</dt>
                <dd className="mt-0.5 text-[14px] text-[#202124]">
                  {draft.respondentName}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#5F6368]">涉及金额</dt>
                <dd className="tabular-nums mt-0.5 text-[14px] font-medium text-[#202124]">
                  {formatCurrency(parseFloat(draft.claimAmount))}
                </dd>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 py-3">
              <div>
                <dt className="text-[12px] text-[#5F6368]">发生区域与类型</dt>
                <dd className="mt-0.5 text-[14px] text-[#202124]">
                  {draft.district} · {draft.category}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#5F6368]">凭证材料</dt>
                <dd className="tabular-nums mt-0.5 text-[14px] text-[#202124]">
                  已附 {draft.evidences.length} 份
                </dd>
              </div>
            </div>
            <div className="py-3">
              <dt className="text-[12px] text-[#5F6368]">主要诉求</dt>
              <dd className="mt-0.5 text-[14px] leading-6 text-[#202124]">
                {draft.demands || '协助调解处理'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-[12px] text-[#5F6368]">
                联系人（仅受理部门可见）
              </dt>
              <dd className="tabular-nums mt-0.5 text-[14px] text-[#202124]">
                {draft.complainantName} · {maskPhone(draft.complainantPhone)}
              </dd>
            </div>
          </dl>

          {/* Privacy & authenticity consent checkbox */}
          <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-[#DADCE0] bg-white p-4">
            <input
              type="checkbox"
              checked={draft.consentChecked}
              onChange={(e) =>
                updateDraft({ consentChecked: e.target.checked })
              }
              className="mt-1 h-5 w-5 shrink-0 accent-[#1A73E8]"
            />
            <span className="text-[14px] leading-6 text-[#202124]">
              我确认所填情况属实，同意文旅主管部门为办理本案之必要核实相关订单与联系涉事企业，并知悉本平台为演示模拟环境。
            </span>
          </label>
        </div>
      )}
    </MobileShell>
  );
}
