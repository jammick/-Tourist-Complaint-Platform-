import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as Select from '@radix-ui/react-select';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  Link2,
  PauseCircle,
  PlayCircle,
  Printer,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { District, EvidenceItem, LawReference } from '../types/case';
import { cn } from '../utils/cn';
import { getEvidencePreviewUrl } from '../utils/evidenceArt';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';

const DISTRICTS: District[] = ['海州区', '云山区', '滨湖区'];

const ASSIGNEES: Record<District, string[]> = {
  海州区: ['陈明（海州区文旅局）', '赵静（海州区文旅局）'],
  云山区: ['刘强（云山区文旅局）', '宋杰（云山区文旅局）'],
  滨湖区: ['周敏（滨湖区文旅局）', '许磊（滨湖区文旅局）'],
};

type DangerActionType = 'reject' | 'transfer' | 'terminate' | 'close' | null;

export function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const cases = useAppStore((s) => s.cases);
  const role = useAppStore((s) => s.role);
  const acceptAndAssignCase = useAppStore((s) => s.acceptAndAssignCase);
  const transitionCaseStatus = useAppStore((s) => s.transitionCaseStatus);
  const updateAssistState = useAppStore((s) => s.updateAssistState);
  const toggleClockPause = useAppStore((s) => s.toggleClockPause);
  const addTimelineNote = useAppStore((s) => s.addTimelineNote);
  const updateMediationRefund = useAppStore((s) => s.updateMediationRefund);

  const item = cases.find((c) => c.id === id);

  const [phoneVisible, setPhoneVisible] = useState(false);
  const [lightboxEvidence, setLightboxEvidence] = useState<EvidenceItem | null>(null);
  const [activeLaw, setActiveLaw] = useState<LawReference | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);

  // Assist modification inline editor
  const [editingAssist, setEditingAssist] = useState(false);
  const [assistNote, setAssistNote] = useState('');

  // Status-driven action states
  const [selectedDistrict, setSelectedDistrict] = useState<District>(
    item?.assist.suggestedDistrict ?? item?.district ?? '海州区'
  );
  const [selectedAssignee, setSelectedAssignee] = useState<string>(
    ASSIGNEES[item?.assist.suggestedDistrict ?? item?.district ?? '海州区'][0] ?? '陈明（海州区文旅局）'
  );
  const [refundInput, setRefundInput] = useState<string>(
    item ? String(item.mediation.refundAmount) : '0'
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

  const handleTogglePhone = () => {
    if (!phoneVisible) {
      setPhoneVisible(true);
      toast.info('已记录敏感信息明文查看审计日志（操作人：当前演示账号）');
    } else {
      setPhoneVisible(false);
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
    toast.success(`已受理案件并分派至 ${selectedDistrict} · ${selectedAssignee}`);
  };

  const handleEnterMediation = () => {
    transitionCaseStatus(
      item.id,
      '调解中',
      '转入调解环节',
      '已完成事实核查与企业答辩核验，现组织投诉双方开展线上调解。'
    );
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
      remarkInput.trim()
    );
    setRemarkInput('');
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
    <div className="px-6 py-5 max-w-[1360px] mx-auto">
      {/* Top Breadcrumb & Title Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8EAED]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/cases"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#F1F3F4] transition-colors"
            aria-label="返回案件列表"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="tabular-nums text-[14px] font-medium text-[#1A73E8]">
                {item.caseNo}
              </span>
              <StatusDot status={item.status} />
              <span className="text-[#DADCE0]" aria-hidden="true">
                |
              </span>
              <TimeLabel
                text={item.timeText}
                urgency={item.urgency}
                paused={item.clockPaused}
              />
            </div>
            <h1 className="mt-1 text-[18px] font-medium text-[#202124] leading-snug">
              {item.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Urgent Red Banner ONLY for overdue cases */}
      {item.urgency === 'overdue' && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F2B8B5] bg-[#FCE8E6] px-4 py-3 text-[#C5221F]"
        >
          <div className="flex items-center gap-2.5 text-[13px] font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              紧急超期督办预警：本案已超期，涉嫌违法强制购物线索且被投诉企业未按期答辩，请优先研判并执行处置。
            </span>
          </div>
          <span className="tabular-nums text-[12px] font-medium">{item.timeText}</span>
        </div>
      )}

      {/* 2-Column Split: 8/12 Left + 4/12 Sticky Right */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 8/12 */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* 1. Case Metadata Grid */}
          <section className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <h2 className="text-[15px] font-medium text-[#202124] mb-4">案件基本信息</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-[13px]">
              <div>
                <dt className="text-[#5F6368]">投诉人</dt>
                <dd className="mt-0.5 font-medium text-[#202124]">{item.complainantName}</dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">联系电话（脱敏保护）</dt>
                <dd className="mt-0.5 flex items-center gap-2 font-medium text-[#202124] tabular-nums">
                  <span>
                    {phoneVisible ? item.complainantPhoneFull : item.complainantPhoneMasked}
                  </span>
                  <button
                    type="button"
                    onClick={handleTogglePhone}
                    aria-label={phoneVisible ? '隐藏明文手机号' : '查看明文手机号（记录审计）'}
                    title={phoneVisible ? '隐藏明文' : '查看明文（将记录审计）'}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[12px] font-normal text-[#1A73E8] hover:bg-[#E8F0FE] transition-colors"
                  >
                    {phoneVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{phoneVisible ? '隐藏' : '查看明文'}</span>
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">被投诉企业 / 主体</dt>
                <dd className="mt-0.5 font-medium text-[#202124]">{item.respondentName}</dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">主体类型与投诉分类</dt>
                <dd className="mt-0.5 text-[#202124]">
                  {item.respondentType} · {item.category}
                </dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">当前管辖与承办人</dt>
                <dd className="mt-0.5 text-[#202124]">
                  {item.district} · {item.assignee}
                </dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">涉案诉求金额</dt>
                <dd className="mt-0.5 font-medium text-[#202124] tabular-nums">
                  ¥ {item.claimAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">提交时间</dt>
                <dd className="mt-0.5 text-[#202124] tabular-nums">{item.createdAt}</dd>
              </div>
              <div>
                <dt className="text-[#5F6368]">最近更新</dt>
                <dd className="mt-0.5 text-[#202124] tabular-nums">{item.updatedAt}</dd>
              </div>
            </dl>

            <div className="mt-4 pt-4 border-t border-[#E8EAED]">
              <h3 className="text-[13px] font-medium text-[#5F6368] mb-1.5">事实与诉求详述</h3>
              <p className="text-[14px] text-[#202124] leading-[1.7] max-w-[40em]">
                {item.description}
              </p>
            </div>
          </section>

          {/* 2. Evidence 4:3 Grid + Lightbox */}
          <section className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[15px] font-medium text-[#202124]">
                证据材料（<span className="tabular-nums">{item.evidences.length}</span> 份）
              </h2>
              <span className="text-[12px] text-[#5F6368]">点击缩略图可放大核验</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {item.evidences.map((ev) => {
                const imgUrl = getEvidencePreviewUrl(ev.kind, ev.title);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setLightboxEvidence(ev)}
                    className="group flex flex-col overflow-hidden rounded-lg border border-[#DADCE0] bg-white text-left hover:border-[#1A73E8] transition-colors"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F8F9FA] border-b border-[#E8EAED]">
                      <img
                        src={imgUrl}
                        alt={ev.title}
                        className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5">
                      <div className="truncate text-[13px] font-medium text-[#202124]">
                        {ev.title}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#5F6368]">
                        <span>{ev.typeLabel}</span>
                        <span className="tabular-nums">{ev.uploadedAt.slice(5)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Enterprise No-Login Response Link */}
          <section className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-[#1A73E8]" />
                <h2 className="text-[15px] font-medium text-[#202124]">被投诉企业免登录应答</h2>
              </div>
              <span
                className={cn(
                  'text-[12px] font-medium',
                  item.enterpriseResponded ? 'text-[#137333]' : 'text-[#5F6368]'
                )}
              >
                {item.enterpriseResponded ? '已提交书面答辩' : '待企业通过链接应答'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E8EAED] bg-[#F8F9FA] px-3 py-2">
              <code className="flex-1 truncate text-[13px] text-[#202124] tabular-nums">
                {enterpriseLink}
              </code>
              <button
                type="button"
                onClick={handleCopyEnterpriseLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DADCE0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1A73E8] hover:bg-[#F1F3F4] transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>复制应答链接</span>
              </button>
            </div>

            {item.enterpriseResponseSummary && (
              <p className="mt-3 rounded-lg bg-[#E6F4EA]/60 border border-[#CEEAD6] px-3 py-2 text-[13px] text-[#202124]">
                {item.enterpriseResponseSummary}
              </p>
            )}
          </section>

          {/* 4. A4 Watermarked Mediation Agreement Preview */}
          <section className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#1A73E8]" />
                <h2 className="text-[15px] font-medium text-[#202124]">旅游投诉调解协议书（预览）</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#5F6368]">
                  文书状态：{item.mediation.signedStatus}
                </span>
                <button
                  type="button"
                  onClick={() => setDocPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DADCE0] bg-white px-3 py-1 text-[12px] font-medium text-[#1A73E8] hover:bg-[#F8F9FA]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>全屏预览</span>
                </button>
              </div>
            </div>

            <div className="doc-watermark rounded-lg border border-[#DADCE0] bg-white p-6 text-[13px] text-[#202124]">
              <div className="text-center border-b border-[#E8EAED] pb-3">
                <div className="text-[16px] font-semibold text-[#202124]">
                  海州市旅游投诉调解协议书
                </div>
                <div className="mt-1 text-[12px] text-[#5F6368] tabular-nums">
                  文号：{item.mediation.docNo} · 演示样例 · 不构成法律意见
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px]">
                <div>
                  <span className="text-[#5F6368]">投诉人：</span>
                  <span className="font-medium">{item.mediation.complainantName}</span>
                </div>
                <div>
                  <span className="text-[#5F6368]">被投诉方：</span>
                  <span className="font-medium">{item.mediation.respondentName}</span>
                </div>
              </div>
              <p className="mt-3 text-[#202124]">
                <span className="text-[#5F6368]">争议概要：</span>
                {item.mediation.disputeSummary}
              </p>
              <ol className="mt-3 list-decimal pl-5 space-y-1.5 leading-relaxed">
                {item.mediation.terms.map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
              </ol>
              <div className="mt-4 pt-3 border-t border-[#E8EAED] flex items-center justify-between text-[12px] text-[#5F6368]">
                <span className="tabular-nums">
                  约定退赔金额：¥{' '}
                  {item.mediation.refundAmount.toLocaleString('zh-CN', {
                    minimumFractionDigits: 2,
                  })}
                </span>
                <span className="tabular-nums">拟定日期：{item.mediation.createdAt}</span>
              </div>
            </div>
          </section>

          {/* 5. Vertical Timeline (1px #DADCE0) */}
          <section className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <h2 className="text-[15px] font-medium text-[#202124] mb-4">办理流转时间轴</h2>
            <ol className="relative border-l border-[#DADCE0] ml-2 space-y-5">
              {item.timeline.map((ev) => (
                <li key={ev.id} className="pl-5 relative">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white',
                      ev.isSystem ? 'bg-[#5F6368]' : 'bg-[#1A73E8]'
                    )}
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px]">
                      <span className="font-medium text-[#202124]">{ev.action}</span>
                      <span className="text-[#5F6368]">
                        {ev.actor}（{ev.role}）
                      </span>
                    </div>
                    <time className="tabular-nums text-[12px] text-[#5F6368]">{ev.timestamp}</time>
                  </div>
                  <p className="mt-1 text-[13px] text-[#5F6368] leading-relaxed">{ev.detail}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* RIGHT 4/12 STICKY */}
        <div className="lg:col-span-4 lg:sticky lg:top-5 space-y-5 min-w-0">
          {/* Understated System Assist Reference Card (Anti-AI-Slop) */}
          <section className="rounded-xl border border-[#DADCE0] bg-[#F8F9FA] p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8EAED]">
              <h2 className="text-[14px] font-medium text-[#202124]">
                系统辅助参考 · 需人工确认
              </h2>
              <span className="text-[12px] text-[#5F6368]">{item.assist.confidenceLabel}</span>
            </div>

            <div className="mt-3 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[#5F6368]">建议管辖地</span>
                <span className="font-medium text-[#202124]">{item.assist.suggestedDistrict}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5F6368]">识别分类</span>
                <span className="font-medium text-[#202124]">{item.assist.categoryTag}</span>
              </div>
              <p className="text-[12px] text-[#5F6368] leading-relaxed">
                {item.assist.jurisdictionBasis}
              </p>

              <ul className="space-y-1.5 pt-1 text-[13px] text-[#202124]">
                {item.assist.summaryPoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#5F6368]" />
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>

              {/* Clickable Law Reference Chips (#1A73E8 text links) */}
              <div className="pt-2 border-t border-[#E8EAED]">
                <div className="text-[12px] text-[#5F6368] mb-1.5">参考依据（点击查阅条文）</div>
                <div className="flex flex-wrap gap-2">
                  {item.assist.lawRefs.map((law) => (
                    <button
                      key={law.code}
                      type="button"
                      onClick={() => setActiveLaw(law)}
                      className="inline-flex items-center gap-1 text-left text-[12px] text-[#1A73E8] hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" />
                      <span>{law.code}</span>
                    </button>
                  ))}
                </div>
              </div>

              {item.assist.modifiedNote && (
                <div className="rounded-lg border border-[#DADCE0] bg-white px-3 py-2 text-[12px] text-[#202124]">
                  人工调整备注：{item.assist.modifiedNote}
                </div>
              )}

              {/* Google Outlined / Text Buttons: 采纳 / 修改 / 忽略 */}
              {editingAssist ? (
                <div className="pt-2 space-y-2">
                  <textarea
                    rows={2}
                    value={assistNote}
                    onChange={(e) => setAssistNote(e.target.value)}
                    placeholder="输入人工修订后的管辖或研判意见..."
                    className="w-full rounded-lg border border-[#DADCE0] bg-white px-2.5 py-1.5 text-[13px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingAssist(false)}
                      className="rounded-lg px-2.5 py-1 text-[12px] text-[#5F6368] hover:bg-[#E8EAED]"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!assistNote.trim()) {
                          toast.error('请填写修订意见');
                          return;
                        }
                        updateAssistState(item.id, 'modified', assistNote.trim());
                        setEditingAssist(false);
                        setAssistNote('');
                        toast.success('已保存人工修订意见');
                      }}
                      className="rounded-lg border border-[#1A73E8] bg-white px-3 py-1 text-[12px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE]"
                    >
                      保存修订
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EAED]">
                  <span className="text-[12px] text-[#5F6368]">
                    {item.assist.state === 'pending' && '待人工确认'}
                    {item.assist.state === 'accepted' && '已人工采纳'}
                    {item.assist.state === 'modified' && '已人工修订'}
                    {item.assist.state === 'ignored' && '已忽略参考'}
                  </span>
                  {!isLeaderReadonly && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          updateAssistState(item.id, 'accepted');
                          handleDistrictChange(item.assist.suggestedDistrict);
                          toast.success('已采纳系统辅助参考，并同步管辖地');
                        }}
                        className="rounded-lg border border-[#DADCE0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE] transition-colors"
                      >
                        采纳
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAssistNote(item.assist.modifiedNote ?? '');
                          setEditingAssist(true);
                        }}
                        className="rounded-lg px-2.5 py-1 text-[12px] font-medium text-[#202124] hover:bg-[#E8EAED] transition-colors"
                      >
                        修改
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateAssistState(item.id, 'ignored');
                          toast.info('已忽略该辅助参考，按人工独立核查办理');
                        }}
                        className="rounded-lg px-2.5 py-1 text-[12px] text-[#5F6368] hover:bg-[#E8EAED] transition-colors"
                      >
                        忽略
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Status-Driven Action Card */}
          <section className="rounded-xl border border-[#DADCE0] bg-white p-4">
            <h2 className="text-[14px] font-medium text-[#202124] mb-3">
              {isLeaderReadonly ? '督办领导批示（只读模式）' : '案件办理操作'}
            </h2>

            {isLeaderReadonly ? (
              <div className="space-y-3">
                <p className="text-[12px] text-[#5F6368] leading-relaxed">
                  当前身份为督办领导，不可直接变更案件状态；您可下达督办批示记入流转时间轴。
                </p>
                <textarea
                  rows={3}
                  value={remarkInput}
                  onChange={(e) => setRemarkInput(e.target.value)}
                  placeholder="输入督办批示内容，例如：请云山区文旅局今日内完成违法线索移送..."
                  className="w-full rounded-lg border border-[#DADCE0] px-3 py-2 text-[13px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                />
                <button
                  type="button"
                  onClick={handlePostRemark}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1765CC] transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>下达督办批示</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {item.status === '待受理' && (
                  <>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[12px] text-[#5F6368] mb-1">核定管辖地</label>
                        <Select.Root
                          value={selectedDistrict}
                          onValueChange={(v) => handleDistrictChange(v as District)}
                        >
                          <Select.Trigger className="flex h-9 w-full items-center justify-between rounded-lg border border-[#DADCE0] bg-white px-3 text-[13px] text-[#202124] hover:bg-[#F8F9FA]">
                            <Select.Value />
                            <Select.Icon>
                              <ChevronDown className="h-4 w-4 text-[#5F6368]" />
                            </Select.Icon>
                          </Select.Trigger>
                          <Select.Portal>
                            <Select.Content className="z-50 overflow-hidden rounded-lg border border-[#DADCE0] bg-white shadow-md">
                              <Select.Viewport className="p-1">
                                {DISTRICTS.map((d) => (
                                  <Select.Item
                                    key={d}
                                    value={d}
                                    className="flex cursor-pointer items-center justify-between rounded-md px-3 py-1.5 text-[13px] text-[#202124] outline-none hover:bg-[#F1F3F4] focus:bg-[#E8F0FE]"
                                  >
                                    <Select.ItemText>{d}</Select.ItemText>
                                    <Select.ItemIndicator>
                                      <Check className="h-3.5 w-3.5 text-[#1A73E8]" />
                                    </Select.ItemIndicator>
                                  </Select.Item>
                                ))}
                              </Select.Viewport>
                            </Select.Content>
                          </Select.Portal>
                        </Select.Root>
                      </div>

                      <div>
                        <label className="block text-[12px] text-[#5F6368] mb-1">分派承办员</label>
                        <Select.Root value={selectedAssignee} onValueChange={setSelectedAssignee}>
                          <Select.Trigger className="flex h-9 w-full items-center justify-between rounded-lg border border-[#DADCE0] bg-white px-3 text-[13px] text-[#202124] hover:bg-[#F8F9FA]">
                            <Select.Value />
                            <Select.Icon>
                              <ChevronDown className="h-4 w-4 text-[#5F6368]" />
                            </Select.Icon>
                          </Select.Trigger>
                          <Select.Portal>
                            <Select.Content className="z-50 overflow-hidden rounded-lg border border-[#DADCE0] bg-white shadow-md">
                              <Select.Viewport className="p-1">
                                {ASSIGNEES[selectedDistrict].map((person) => (
                                  <Select.Item
                                    key={person}
                                    value={person}
                                    className="flex cursor-pointer items-center justify-between rounded-md px-3 py-1.5 text-[13px] text-[#202124] outline-none hover:bg-[#F1F3F4] focus:bg-[#E8F0FE]"
                                  >
                                    <Select.ItemText>{person}</Select.ItemText>
                                    <Select.ItemIndicator>
                                      <Check className="h-3.5 w-3.5 text-[#1A73E8]" />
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
                      <button
                        type="button"
                        onClick={handleAcceptAssign}
                        className="w-full rounded-lg bg-[#1A73E8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1765CC] transition-colors"
                      >
                        确认受理并分派
                      </button>
                      <button
                        type="button"
                        onClick={() => setDangerAction('reject')}
                        className="w-full rounded-lg border border-[#DADCE0] bg-white px-4 py-2 text-[13px] font-medium text-[#C5221F] hover:bg-[#FCE8E6]/60 transition-colors"
                      >
                        不予受理
                      </button>
                    </div>
                  </>
                )}

                {item.status === '处理中' && (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleEnterMediation}
                      className="w-full rounded-lg bg-[#1A73E8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1765CC] transition-colors"
                    >
                      核查完毕 · 进入调解
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleClockPause(item.id, '第三方鉴定/检测期间按规中止 60 日计时');
                        toast.info(item.clockPaused ? '已恢复 60 日办结计时' : '已中止 60 日办结计时');
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DADCE0] bg-white px-4 py-2 text-[13px] font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
                    >
                      {item.clockPaused ? (
                        <>
                          <PlayCircle className="h-4 w-4 text-[#137333]" />
                          <span>恢复办结计时</span>
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-4 w-4 text-[#5F6368]" />
                          <span>鉴定检测中止计时</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDangerAction('transfer')}
                      className="w-full rounded-lg border border-[#DADCE0] bg-white px-4 py-2 text-[13px] font-medium text-[#C5221F] hover:bg-[#FCE8E6]/60 transition-colors"
                    >
                      涉嫌违法 · 转执法移送
                    </button>
                  </div>
                )}

                {item.status === '调解中' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[12px] text-[#5F6368] mb-1">
                        拟定退赔金额（元）
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={refundInput}
                        onChange={(e) => setRefundInput(e.target.value)}
                        className="w-full h-9 rounded-lg border border-[#DADCE0] px-3 text-[13px] text-[#202124] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setDangerAction('close')}
                      className="w-full rounded-lg bg-[#1A73E8] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1765CC] transition-colors"
                    >
                      达成调解并结案归档
                    </button>
                    <button
                      type="button"
                      onClick={() => setDangerAction('terminate')}
                      className="w-full rounded-lg border border-[#DADCE0] bg-white px-4 py-2 text-[13px] font-medium text-[#C5221F] hover:bg-[#FCE8E6]/60 transition-colors"
                    >
                      终止调解并转执法
                    </button>
                  </div>
                )}

                {(item.status === '已移送' || item.status === '已结案') && (
                  <div className="rounded-lg border border-[#E8EAED] bg-[#F8F9FA] p-3 text-[12px] text-[#5F6368] flex items-start gap-2">
                    <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#5F6368]" />
                    <span>
                      本案当前状态为「{item.status}」，主流程已完结归档。您仍可在下方追加回访或复核记录。
                    </span>
                  </div>
                )}

                {/* Supplemental Timeline Remark */}
                <div className="pt-3 border-t border-[#E8EAED] space-y-2">
                  <label className="block text-[12px] text-[#5F6368]">补充办理记录 / 回访备注</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={remarkInput}
                      onChange={(e) => setRemarkInput(e.target.value)}
                      placeholder="输入核查进展或沟通备忘..."
                      className="flex-1 h-9 rounded-lg border border-[#DADCE0] px-3 text-[13px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                    />
                    <button
                      type="button"
                      onClick={handlePostRemark}
                      className="rounded-lg border border-[#DADCE0] bg-white px-3 text-[13px] font-medium text-[#1A73E8] hover:bg-[#F8F9FA]"
                    >
                      记录
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Evidence Lightbox Dialog */}
      <Dialog.Root
        open={Boolean(lightboxEvidence)}
        onOpenChange={(open) => !open && setLightboxEvidence(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#202124]/60" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#DADCE0] bg-white p-5 shadow-2xl">
            {lightboxEvidence && (
              <>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <Dialog.Title className="text-[16px] font-medium text-[#202124]">
                      {lightboxEvidence.title}
                    </Dialog.Title>
                    <Dialog.Description className="text-[12px] text-[#5F6368] mt-0.5">
                      {lightboxEvidence.typeLabel} · 上传于 {lightboxEvidence.uploadedAt}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close
                    aria-label="关闭预览"
                    className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4]"
                  >
                    <X className="h-4 w-4" />
                  </Dialog.Close>
                </div>
                <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#E8EAED] bg-[#F8F9FA]">
                  <img
                    src={getEvidencePreviewUrl(lightboxEvidence.kind, lightboxEvidence.title)}
                    alt={lightboxEvidence.title}
                    className="h-full w-full object-contain"
                  />
                </div>
                <p className="mt-3 text-[13px] text-[#202124]">{lightboxEvidence.summary}</p>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Law Reference Dialog */}
      <Dialog.Root open={Boolean(activeLaw)} onOpenChange={(open) => !open && setActiveLaw(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#202124]/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#DADCE0] bg-white p-5 shadow-xl">
            {activeLaw && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Dialog.Title className="text-[15px] font-medium text-[#202124]">
                      {activeLaw.code}
                    </Dialog.Title>
                    <Dialog.Description className="text-[12px] text-[#5F6368] mt-0.5">
                      {activeLaw.title}（{activeLaw.article}）
                    </Dialog.Description>
                  </div>
                  <Dialog.Close
                    aria-label="关闭"
                    className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4]"
                  >
                    <X className="h-4 w-4" />
                  </Dialog.Close>
                </div>
                <p className="mt-4 rounded-lg bg-[#F8F9FA] border border-[#E8EAED] p-3.5 text-[13px] text-[#202124] leading-relaxed">
                  {activeLaw.summary}
                </p>
                <p className="mt-3 text-[11px] text-[#5F6368]">
                  注：演示样例条文摘要，仅供参考，具体适用以正式法律法规文本及人工核定为准。
                </p>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Full A4 Mediation Agreement Preview Dialog */}
      <Dialog.Root open={docPreviewOpen} onOpenChange={setDocPreviewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#202124]/50" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[640px] max-h-[86vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#DADCE0] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <Dialog.Title className="text-[15px] font-medium text-[#202124]">
                调解协议书 A4 样张预览
              </Dialog.Title>
              <Dialog.Close
                aria-label="关闭"
                className="rounded-full p-1 text-[#5F6368] hover:bg-[#F1F3F4]"
              >
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
            <div className="doc-watermark rounded-lg border border-[#DADCE0] p-8 space-y-4 text-[14px] text-[#202124]">
              <div className="text-center border-b border-[#E8EAED] pb-4">
                <div className="text-[18px] font-semibold">海州市旅游投诉调解协议书</div>
                <div className="mt-1 text-[12px] text-[#5F6368] tabular-nums">
                  {item.mediation.docNo} · 演示样例 · 不构成法律意见
                </div>
              </div>
              <div className="space-y-1.5 text-[13px]">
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
              <div className="pt-6 grid grid-cols-2 gap-6 text-[13px] text-[#5F6368]">
                <div>投诉人签章：________________</div>
                <div>被投诉方签章：________________</div>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Mandatory-Reason Confirmation Dialog for Irreversible Actions */}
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
