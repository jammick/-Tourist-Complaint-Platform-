import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileCheck2,
  Star,
  XCircle,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CaseTimeline } from '../components/CaseTimeline';
import { EvidenceCard } from '../components/EvidenceCard';
import { MobileShell } from '../components/MobileShell';
import { SignaturePad } from '../components/SignaturePad';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import {
  confirmMediationSign,
  fetchCaseDetailAsync,
  rejectNegotiationAsync,
  submitCaseEvaluation,
} from '../services/complaintService';
import { DEMO_PHONE } from '../services/mockData';
import { useComplaintStore } from '../store/useComplaintStore';
import { cn } from '../utils/cn';
import { formatCurrency, maskPhone } from '../utils/format';

interface StarRowProps {
  label: string;
  value: number;
  onChange: (score: number) => void;
}

function StarRatingRow({ label, value, onChange }: StarRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-[14px] text-ink">{label}</span>
      <div className="flex items-center gap-0.5" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${label} ${star} 星`}
              onClick={() => onChange(star)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-[140ms] hover:bg-subtle"
            >
              <Star
                className={cn(
                  'h-5 w-5',
                  active ? 'fill-warning text-warning' : 'text-line-strong',
                )}
                strokeWidth={1.8}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const caseItem = useComplaintStore((s) =>
    s.cases.find((item) => item.id === id),
  );
  const upsertCase = useComplaintStore((s) => s.upsertCase);
  const signMediation = useComplaintStore((s) => s.signMediation);
  const rejectNegotiation = useComplaintStore((s) => s.rejectNegotiation);
  const saveEvaluation = useComplaintStore((s) => s.saveEvaluation);

  const [detailsOpen, setDetailsOpen] = useState(true);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  const [speedRating, setSpeedRating] = useState(5);
  const [attitudeRating, setAttitudeRating] = useState(5);
  const [resultRating, setResultRating] = useState(5);
  const [evalComment, setEvalComment] = useState('');
  const [submittingEval, setSubmittingEval] = useState(false);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchCaseDetailAsync(id).then((remote) => {
      if (!cancelled && remote) {
        upsertCase(remote);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [id, upsertCase]);

  if (!caseItem) {
    return (
      <MobileShell title="案件详情" showBack backTo="/query">
        <div className="bento-shell">
          <div className="bento-card px-4 py-10 text-center">
            <p className="text-[16px] font-semibold text-ink">
              未找到编号为 {id} 的投诉案件
            </p>
            <p className="mt-1 text-[14px] text-ink-2">
              可能已被重置或编号输入有误
            </p>
            <div className="mt-5 flex justify-center">
              <Button variant="secondary" size="md" onClick={() => navigate('/query')}>
                返回进度查询
              </Button>
            </div>
          </div>
        </div>
      </MobileShell>
    );
  }

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(caseItem.id);
      toast.success('投诉编号已复制');
    } catch {
      toast.success(`编号：${caseItem.id}`);
    }
  };

  const ownerPhone = caseItem.complainantPhone || DEMO_PHONE;

  const handleSignSubmit = async () => {
    if (!signatureData) {
      toast.error('请先在签字区手写签名，或点击“示例签字”');
      return;
    }
    setSigning(true);
    try {
      const res = await confirmMediationSign(caseItem.id, ownerPhone, signatureData);
      if (res.remoteCase) {
        upsertCase(res.remoteCase);
      } else {
        signMediation(caseItem.id, res.signedAt, res.signatureDataUrl);
      }
      toast.success('已完成和解方案签字确认，案件已标记为已和解');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '签字提交失败');
    } finally {
      setSigning(false);
    }
  };

  const handleRejectSubmit = async () => {
    if (rejectReason.trim().length < 5) {
      toast.error('请填写不少于 5 个字的不接受/终止协商理由');
      return;
    }
    setRejecting(true);
    try {
      const res = await rejectNegotiationAsync(
        caseItem.id,
        ownerPhone,
        rejectReason.trim(),
      );
      if (res.remoteCase) {
        upsertCase(res.remoteCase);
      } else {
        rejectNegotiation(caseItem.id, res.closedAt, res.reason);
      }
      setRejectOpen(false);
      setRejectReason('');
      toast.success('已拒绝方案并结束协商，案件状态已更新为未达成');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '结束协商失败');
    } finally {
      setRejecting(false);
    }
  };

  const handleEvalSubmit = async () => {
    if (speedRating < 1 || attitudeRating < 1 || resultRating < 1) {
      toast.error('请为三项指标分别打分');
      return;
    }
    setSubmittingEval(true);
    try {
      const res = await submitCaseEvaluation(caseItem.id, ownerPhone, {
        speedRating,
        attitudeRating,
        resultRating,
        comment: evalComment.trim(),
      });
      if (res.remoteCase) {
        upsertCase(res.remoteCase);
      } else {
        saveEvaluation(caseItem.id, {
          speedRating,
          attitudeRating,
          resultRating,
          comment: evalComment.trim(),
          submittedAt: res.submittedAt,
        });
      }
      toast.success('感谢您的评价，已同步归档');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '评价提交失败');
    } finally {
      setSubmittingEval(false);
    }
  };

  return (
    <MobileShell title="办理详情" showBack backTo="/query">
      <div className="space-y-4 pb-8">
        {/* Deep Coastal Dossier Summary Hero */}
        <section className="hero-coastal-dark rounded-2xl p-4 space-y-3">
          <div className="pointer-events-none absolute inset-0 opacity-28">
            <HaizhouCoastalPanorama />
          </div>
          <div className="relative z-10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CaseStatusBadge status={caseItem.status} size="md" />
              <DeadlineChip
                text={caseItem.timeInfo.text}
                urgency={caseItem.timeInfo.urgency}
              />
            </div>

            <h2 className="text-[19px] font-bold leading-[1.35] text-surface">
              {caseItem.title}
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface/15 pt-2.5">
              <span className="font-mono-code text-[13.5px] text-brand-100">
                {caseItem.id}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg glass-pill-dark px-3.5 text-[13.5px] font-medium text-surface active:scale-[0.98]"
              >
                <Copy className="h-4 w-4 text-brand-100" />
                <span>复制编号</span>
              </button>
            </div>
          </div>
        </section>

        {/* Direct Enterprise Negotiation Card */}
        <div className="bento-shell">
          <section className="bento-card p-4">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-700">
              <Building2 className="h-4 w-4 text-brand-600" />
              <span>协商处理企业</span>
            </div>
            <div className="mt-1 text-[16px] font-semibold text-ink">
              {caseItem.respondentName}
            </div>
            <p className="mt-1 text-[14px] leading-6 text-ink-2">
              {caseItem.enterpriseResponseSummary ||
                '本案由旅游企业直连工作台负责沟通响应，承诺 24 小时内首次反馈、7 日内给出明确协商方案。'}
            </p>
            <div className="mt-3 rounded-md inset-well px-3 py-2 text-[14px] text-ink-2">
              所属区域与地址：{caseItem.district} · {caseItem.respondentAddress || '海州市合作文旅商户'}
            </div>
            {caseItem.status === '待处理' && (
              <div className="mt-3 border-t border-line pt-2.5">
                <button
                  type="button"
                  onClick={() => setRejectOpen((v) => !v)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {rejectOpen ? '收起结束协商说明' : '暂不等待企业响应？主动结束协商（标记未达成）'}
                </button>
                {rejectOpen && (
                  <div className="mt-2.5 space-y-2.5 rounded-lg inset-well p-3">
                    <textarea
                      rows={2}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="请填写结束协商原因（不少于 5 个字）..."
                      className="w-full resize-none rounded-lg border border-line-strong bg-surface p-2.5 text-[15px] leading-6 focus:border-brand-600 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="md" onClick={() => setRejectOpen(false)}>
                        取消
                      </Button>
                      <Button
                        variant="danger-outline"
                        size="md"
                        onClick={handleRejectSubmit}
                        loading={rejecting}
                      >
                        确认结束协商
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Enterprise settlement proposal + tourist sign / reject */}
        {caseItem.status === '协商中' &&
          caseItem.mediation &&
          !caseItem.mediation.signed && (
            <div className="bento-shell bg-gradient-to-b from-brand-100/80 to-brand-50/80 border-brand-200">
              <section className="bento-card space-y-4 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-50 border border-brand-200 text-brand-600">
                      <FileCheck2 className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="text-[16px] font-semibold text-ink">
                        企业协商和解方案待确认
                      </h3>
                      <p className="font-mono-code text-[12px] text-ink-2">
                        {caseItem.mediation.docNo}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-warning-line bg-warning-bg px-2.5 py-0.5 text-[12px] font-semibold text-warning">
                    需您确认
                  </span>
                </div>

                <div className="doc-watermark space-y-2.5 rounded-lg border border-line-strong bg-surface p-3.5 text-[14px] leading-6 text-ink shadow-inner">
                  <p>{caseItem.mediation.summary}</p>
                  <div className="flex items-baseline justify-between rounded-md inset-well px-3 py-2">
                    <span className="text-[13px] font-medium text-ink-2">企业承诺退赔金额</span>
                    <span className="font-num tabular-nums text-[21px] font-bold text-success">
                      {formatCurrency(caseItem.mediation.refundAmount)}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-[14px] leading-6 text-ink-2">
                    {caseItem.mediation.commitment}
                  </p>
                  <p className="border-t border-line pt-2 text-[12px] text-ink-3">
                    演示样例 · 双方协商确认凭证
                  </p>
                </div>

                <SignaturePad onChange={setSignatureData} />

                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleSignSubmit}
                  loading={signing}
                  disabled={!signatureData}
                  className="w-full"
                >
                  接受方案并签字确认和解
                </Button>

                <div className="border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setRejectOpen((v) => !v)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
                  >
                    <XCircle className="h-4 w-4" />
                    {rejectOpen ? '收起拒绝原因' : '不接受当前方案？拒绝并结束协商'}
                  </button>

                  {rejectOpen && (
                    <div className="mt-2.5 space-y-3 rounded-lg inset-well p-3.5">
                      <label
                        htmlFor="reject-reason"
                        className="block text-[14px] font-medium text-ink"
                      >
                        不接受原因 / 结束协商说明（必填，至少 5 字）
                      </label>
                      <textarea
                        id="reject-reason"
                        rows={3}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="请说明退赔金额或履约方式不认可之处..."
                        className="w-full resize-none rounded-lg border border-line-strong bg-surface p-3 text-[16px] leading-6 focus:border-brand-600 focus:outline-none"
                      />
                      <div className="flex justify-end gap-3">
                        <Button
                          variant="secondary"
                          size="md"
                          onClick={() => setRejectOpen(false)}
                        >
                          取消
                        </Button>
                        <Button
                          variant="danger-outline"
                          size="md"
                          onClick={handleRejectSubmit}
                          loading={rejecting}
                        >
                          确认拒绝并标记未达成
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

        {/* Unresolved / Negotiation failed */}
        {caseItem.status === '未达成' && (
          <div className="bento-shell">
            <section className="bento-card border-danger-line bg-danger-bg/40 p-4">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-danger">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>双方协商未达成一致</span>
              </div>
              <p className="mt-2 text-[14px] leading-6 text-ink">
                {caseItem.closeReason || '双方未能就退赔或履约方案达成一致，已结束本次线上协商。'}
              </p>
            </section>
          </div>
        )}

        {/* Closed (已和解 / 未达成) -> evaluation */}
        {(caseItem.status === '已和解' || caseItem.status === '未达成') && (
          <div className="bento-shell">
            <section className="bento-card space-y-4 p-4">
              {caseItem.mediation?.signed && (
                <div className="flex items-center justify-between rounded-md border border-success-line bg-success-bg px-3.5 py-2.5 text-[14px] text-success">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    和解方案已于 {caseItem.mediation.signedAt} 签字确认
                  </span>
                </div>
              )}

              {!caseItem.evaluation?.submitted ? (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-[16px] font-semibold text-ink">
                      请为本次协商服务进行评价
                    </h3>
                    <p className="mt-0.5 text-[14px] text-ink-2">
                      您的评价将帮助涉事商家持续改进服务质量与协商效率
                    </p>
                  </div>

                  <div className="divide-y divide-line rounded-lg inset-well px-3">
                    <StarRatingRow
                      label="响应速度"
                      value={speedRating}
                      onChange={setSpeedRating}
                    />
                    <StarRatingRow
                      label="沟通态度"
                      value={attitudeRating}
                      onChange={setAttitudeRating}
                    />
                    <StarRatingRow
                      label="协商结果"
                      value={resultRating}
                      onChange={setResultRating}
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={evalComment}
                    onChange={(e) => setEvalComment(e.target.value)}
                    placeholder="可补充写下您的建议或感受（选填）"
                    className="w-full resize-none rounded-lg border border-line-strong bg-surface p-3 text-[16px] leading-6 focus:border-brand-600 focus:outline-none"
                  />

                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleEvalSubmit}
                    loading={submittingEval}
                    className="w-full"
                  >
                    提交满意度评价
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[16px] font-semibold text-ink">
                      已完成满意度评价
                    </h3>
                    <span className="font-num tabular-nums text-[12px] text-ink-2">
                      {caseItem.evaluation.submittedAt}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg inset-well p-3 text-center">
                    <div>
                      <div className="text-[12px] text-ink-2">响应速度</div>
                      <div className="font-num tabular-nums mt-0.5 text-[15px] font-semibold text-ink">
                        {caseItem.evaluation.speedRating} 星
                      </div>
                    </div>
                    <div>
                      <div className="text-[12px] text-ink-2">沟通态度</div>
                      <div className="font-num tabular-nums mt-0.5 text-[15px] font-semibold text-ink">
                        {caseItem.evaluation.attitudeRating} 星
                      </div>
                    </div>
                    <div>
                      <div className="text-[12px] text-ink-2">协商结果</div>
                      <div className="font-num tabular-nums mt-0.5 text-[15px] font-semibold text-ink">
                        {caseItem.evaluation.resultRating} 星
                      </div>
                    </div>
                  </div>
                  {caseItem.evaluation.comment && (
                    <p className="text-[14px] leading-6 text-ink-2">
                      评价留言：{caseItem.evaluation.comment}
                    </p>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 2-col summary + Multimedia Evidence Bento card */}
        <div className="bento-shell">
          <section className="bento-card p-4">
            <h3 className="text-[16px] font-semibold text-ink">案件卷宗与举证</h3>
            <dl className="mt-3 grid grid-cols-2 gap-2.5 text-[14px]">
              <div className="rounded-md inset-well p-2.5">
                <dt className="text-[12px] text-ink-2">涉及商家</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {caseItem.respondentName}
                </dd>
              </div>
              <div className="rounded-md inset-well p-2.5">
                <dt className="text-[12px] text-ink-2">诉求金额</dt>
                <dd className="font-num tabular-nums mt-0.5 font-bold text-brand-700">
                  {formatCurrency(caseItem.claimAmount)}
                </dd>
              </div>
              <div className="rounded-md inset-well p-2.5">
                <dt className="text-[12px] text-ink-2">问题类型</dt>
                <dd className="mt-0.5 font-medium text-ink">{caseItem.category}</dd>
              </div>
              <div className="rounded-md inset-well p-2.5">
                <dt className="text-[12px] text-ink-2">发生日期</dt>
                <dd className="font-num tabular-nums mt-0.5 font-medium text-ink">
                  {caseItem.incidentDate}
                </dd>
              </div>
              <div className="col-span-2 rounded-md inset-well p-2.5">
                <dt className="text-[12px] text-ink-2">投诉人（已脱敏保护）</dt>
                <dd className="font-num tabular-nums mt-0.5 font-medium text-ink">
                  {caseItem.complainantName} · {maskPhone(caseItem.complainantPhone)}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              aria-expanded={detailsOpen}
              className="mt-3 flex min-h-[44px] w-full items-center justify-between border-t border-line pt-3 text-[14px] font-semibold text-brand-600"
            >
              <span>
                {detailsOpen
                  ? '收起详细经过与凭证'
                  : `查看详细经过与凭证（${caseItem.evidences.length} 份）`}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-200',
                  detailsOpen && 'rotate-180',
                )}
              />
            </button>

            {detailsOpen && (
              <div className="mt-3 space-y-4 border-t border-line pt-3">
                <div>
                  <div className="text-[12px] font-semibold text-ink-2">投诉经过</div>
                  <p className="mt-1 text-[15px] leading-[1.7] text-ink">
                    {caseItem.description}
                  </p>
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-ink-2">投诉诉求</div>
                  <p className="mt-1 text-[15px] leading-[1.7] text-ink">
                    {caseItem.demands}
                  </p>
                </div>
                {caseItem.evidences.length > 0 && (
                  <div>
                    <div className="mb-2 text-[12px] font-semibold text-ink-2">已提交多媒体凭证</div>
                    <div className="grid grid-cols-2 gap-3">
                      {caseItem.evidences.map((ev) => (
                        <EvidenceCard key={ev.id} item={ev} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* CaseTimeline Bento Card */}
        <div className="bento-shell">
          <section className="bento-card p-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold text-ink">办理流转进度</h3>
              <span className="text-[12px] text-ink-2">
                含{' '}
                <span className="rounded-xs border border-brand-200 bg-brand-50 px-1 text-brand-600">
                  商
                </span>{' '}
                标记为企业回应
              </span>
            </div>
            <CaseTimeline
              nodes={caseItem.timeline}
              status={caseItem.status}
              timeText={caseItem.timeInfo.text}
              timeUrgency={caseItem.timeInfo.urgency}
            />
          </section>
        </div>
      </div>
    </MobileShell>
  );
}
