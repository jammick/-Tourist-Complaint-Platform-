import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileCheck2,
  Phone,
  Scale,
  Star,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CaseTimeline } from '../components/CaseTimeline';
import { EvidenceCard } from '../components/EvidenceCard';
import { MobileShell } from '../components/MobileShell';
import { PrimaryButton, SecondaryButton } from '../components/PrimaryButton';
import { SignaturePad } from '../components/SignaturePad';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import {
  confirmMediationSign,
  submitCaseEvaluation,
  submitCaseReviewRequest,
} from '../services/complaintService';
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
    <div className="flex items-center justify-between gap-2">
      <span className="text-[14px] text-[#202124]">{label}</span>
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
              className="inline-flex h-11 w-10 items-center justify-center rounded-full transition-colors hover:bg-[#F1F3F4]"
            >
              <Star
                className={cn(
                  'h-5 w-5',
                  active
                    ? 'fill-[#B06000] text-[#B06000]'
                    : 'text-[#DADCE0]',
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
  const signMediation = useComplaintStore((s) => s.signMediation);
  const saveEvaluation = useComplaintStore((s) => s.saveEvaluation);
  const saveReviewRequest = useComplaintStore((s) => s.saveReviewRequest);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  const [speedRating, setSpeedRating] = useState(5);
  const [attitudeRating, setAttitudeRating] = useState(5);
  const [resultRating, setResultRating] = useState(5);
  const [evalComment, setEvalComment] = useState('');
  const [submittingEval, setSubmittingEval] = useState(false);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewReason, setReviewReason] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!caseItem) {
    return (
      <MobileShell title="案件详情" showBack backTo="/query">
        <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] px-4 py-10 text-center">
          <p className="text-[16px] font-medium text-[#202124]">
            未找到编号为 {id} 的投诉案件
          </p>
          <p className="mt-1 text-[13px] text-[#5F6368]">
            可能已被重置或编号输入有误
          </p>
          <div className="mt-5 flex justify-center">
            <SecondaryButton onClick={() => navigate('/query')}>
              返回进度查询
            </SecondaryButton>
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

  const handleSignSubmit = async () => {
    if (!signatureData) {
      toast.error('请先在签字区手写签名，或点击“示例签字”');
      return;
    }
    setSigning(true);
    try {
      const res = await confirmMediationSign(signatureData);
      signMediation(caseItem.id, res.signedAt, res.signatureDataUrl);
      toast.success('已完成调解协议书签字确认，案件已结案');
    } finally {
      setSigning(false);
    }
  };

  const handleEvalSubmit = async () => {
    if (speedRating < 1 || attitudeRating < 1 || resultRating < 1) {
      toast.error('请为三项指标分别打分');
      return;
    }
    setSubmittingEval(true);
    try {
      const res = await submitCaseEvaluation();
      saveEvaluation(caseItem.id, {
        speedRating,
        attitudeRating,
        resultRating,
        comment: evalComment.trim(),
        submittedAt: res.submittedAt,
      });
      toast.success('感谢您的评价，已同步归档');
    } finally {
      setSubmittingEval(false);
    }
  };

  const handleReviewSubmit = async () => {
    if (reviewReason.trim().length < 6) {
      toast.error('请填写不少于 6 个字的复核理由');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await submitCaseReviewRequest();
      saveReviewRequest(caseItem.id, reviewReason.trim(), res.requestedAt);
      setReviewOpen(false);
      setReviewReason('');
      toast.success('复核申请已提交，督办科室将在 5 个工作日内反馈');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <MobileShell title="办理详情" showBack backTo="/query">
      <div className="space-y-5 pb-8">
        {/* Top status & title summary */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <StatusDot status={caseItem.status} />
            <TimeLabel timeInfo={caseItem.timeInfo} />
          </div>

          <h2 className="text-[20px] font-medium leading-[1.35] text-[#202124]">
            {caseItem.title}
          </h2>

          <div className="flex items-center gap-2 text-[13px] text-[#5F6368]">
            <span className="font-mono-code">{caseItem.id}</span>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-2 text-[12px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE]"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>复制</span>
            </button>
          </div>
        </section>

        {/* Plain-language department card: 由哪个部门处理 */}
        <section className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#5F6368]">
            <Building2 className="h-4 w-4 text-[#1A73E8]" />
            <span>由哪个部门处理</span>
          </div>
          <div className="mt-1 text-[15px] font-medium text-[#202124]">
            {caseItem.departmentName}
          </div>
          <p className="mt-1 text-[13px] leading-6 text-[#5F6368]">
            {caseItem.departmentReason}
          </p>
          <div className="mt-3 flex items-center gap-1.5 border-t border-[#E8EAED] pt-2.5 text-[13px] text-[#202124]">
            <Phone className="h-3.5 w-3.5 text-[#5F6368]" />
            <span className="tabular-nums">
              咨询电话：{caseItem.departmentPhone}
            </span>
          </div>
        </section>

        {/* Status-driven action card: 调解中 -> agreement + canvas e-sign */}
        {caseItem.status === '调解中' && caseItem.mediation && !caseItem.mediation.signed && (
          <section className="space-y-4 rounded-2xl border border-[#1A73E8] bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 shrink-0 text-[#1A73E8]" />
                <div>
                  <h3 className="text-[16px] font-medium text-[#202124]">
                    调解协议书待确认
                  </h3>
                  <p className="font-mono-code text-[12px] text-[#5F6368]">
                    {caseItem.mediation.docNo}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded bg-[#E8F0FE] px-2 py-0.5 text-[11px] font-medium text-[#1A73E8]">
                需您确认
              </span>
            </div>

            <div className="space-y-2 rounded-xl bg-[#F8F9FA] p-3.5 text-[14px] leading-6 text-[#202124]">
              <p>{caseItem.mediation.summary}</p>
              <div className="flex items-baseline justify-between rounded-lg bg-white px-3 py-2">
                <span className="text-[13px] text-[#5F6368]">约定退赔金额</span>
                <span className="tabular-nums text-[18px] font-semibold text-[#137333]">
                  {formatCurrency(caseItem.mediation.refundAmount)}
                </span>
              </div>
              <p className="whitespace-pre-line text-[13px] leading-6 text-[#5F6368]">
                {caseItem.mediation.commitment}
              </p>
              <p className="border-t border-[#E8EAED] pt-2 text-[11px] text-[#5F6368]">
                演示样例 · 不构成法律意见
              </p>
            </div>

            <SignaturePad onChange={setSignatureData} />

            <PrimaryButton
              onClick={handleSignSubmit}
              loading={signing}
              loadingText="正在确认…"
              disabled={!signatureData}
            >
              确认协议并提交签字
            </PrimaryButton>
          </section>
        )}

        {/* Status-driven card: 已移送 */}
        {caseItem.status === '已移送' && caseItem.transferNote && (
          <section className="rounded-2xl border border-[#DADCE0] bg-white p-4">
            <div className="flex items-center gap-2 text-[15px] font-medium text-[#202124]">
              <Scale className="h-4 w-4 text-[#5F6368]" />
              <span>已移送行政执法部门跟进</span>
            </div>
            <p className="mt-2 text-[13px] leading-6 text-[#5F6368]">
              {caseItem.transferNote}
            </p>
          </section>
        )}

        {/* Status-driven card: 已结案 -> 3-metric star rating + unsatisfied review request */}
        {caseItem.status === '已结案' && (
          <section className="space-y-4 rounded-2xl border border-[#DADCE0] bg-white p-4">
            {caseItem.mediation?.signed && (
              <div className="flex items-center justify-between rounded-xl bg-[#E6F4EA] px-3.5 py-2.5 text-[13px] text-[#137333]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  调解协议书已于 {caseItem.mediation.signedAt} 签字确认
                </span>
              </div>
            )}

            {!caseItem.evaluation?.submitted ? (
              <div className="space-y-3">
                <div>
                  <h3 className="text-[16px] font-medium text-[#202124]">
                    请为本次办理进行评价
                  </h3>
                  <p className="mt-0.5 text-[13px] text-[#5F6368]">
                    您的反馈将帮助海州市文旅部门持续改进服务效率
                  </p>
                </div>

                <div className="divide-y divide-[#E8EAED] rounded-xl border border-[#E8EAED] px-3">
                  <StarRatingRow
                    label="办理速度"
                    value={speedRating}
                    onChange={setSpeedRating}
                  />
                  <StarRatingRow
                    label="服务态度"
                    value={attitudeRating}
                    onChange={setAttitudeRating}
                  />
                  <StarRatingRow
                    label="处理结果"
                    value={resultRating}
                    onChange={setResultRating}
                  />
                </div>

                <textarea
                  rows={2}
                  value={evalComment}
                  onChange={(e) => setEvalComment(e.target.value)}
                  placeholder="可补充写下您的建议或感受（选填）"
                  className="w-full resize-none rounded-xl border border-[#DADCE0] bg-white p-3 text-[16px] leading-6 focus:border-[#1A73E8] focus:outline-none"
                />

                <PrimaryButton
                  onClick={handleEvalSubmit}
                  loading={submittingEval}
                  loadingText="提交中…"
                >
                  提交满意度评价
                </PrimaryButton>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-medium text-[#202124]">
                    已完成满意度评价
                  </h3>
                  <span className="tabular-nums text-[12px] text-[#5F6368]">
                    {caseItem.evaluation.submittedAt}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8F9FA] p-3 text-center">
                  <div>
                    <div className="text-[12px] text-[#5F6368]">办理速度</div>
                    <div className="tabular-nums mt-0.5 text-[15px] font-medium text-[#202124]">
                      {caseItem.evaluation.speedRating} 星
                    </div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#5F6368]">服务态度</div>
                    <div className="tabular-nums mt-0.5 text-[15px] font-medium text-[#202124]">
                      {caseItem.evaluation.attitudeRating} 星
                    </div>
                  </div>
                  <div>
                    <div className="text-[12px] text-[#5F6368]">处理结果</div>
                    <div className="tabular-nums mt-0.5 text-[15px] font-medium text-[#202124]">
                      {caseItem.evaluation.resultRating} 星
                    </div>
                  </div>
                </div>
                {caseItem.evaluation.comment && (
                  <p className="text-[13px] leading-6 text-[#5F6368]">
                    评价留言：{caseItem.evaluation.comment}
                  </p>
                )}
              </div>
            )}

            {/* Unsatisfied review request */}
            <div className="border-t border-[#E8EAED] pt-3">
              {caseItem.evaluation?.reviewRequested ? (
                <div className="rounded-xl bg-[#FEF7E0] p-3 text-[13px] leading-6 text-[#B06000]">
                  <div className="font-medium">
                    已申请结果复核（{caseItem.evaluation.reviewRequestedAt}）
                  </div>
                  <p className="mt-0.5 text-[#5F6368]">
                    理由：{caseItem.evaluation.reviewReason}
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setReviewOpen((v) => !v)}
                    className="inline-flex min-h-[40px] items-center text-[13px] font-medium text-[#5F6368] underline-offset-4 hover:text-[#202124] hover:underline"
                  >
                    {reviewOpen ? '收起复核申请' : '对处理结果不满意？申请复核'}
                  </button>

                  {reviewOpen && (
                    <div className="mt-2 space-y-2.5 rounded-xl border border-[#DADCE0] bg-[#F8F9FA] p-3.5">
                      <label
                        htmlFor="review-reason"
                        className="block text-[13px] font-medium text-[#202124]"
                      >
                        复核理由（必填）
                      </label>
                      <textarea
                        id="review-reason"
                        rows={3}
                        value={reviewReason}
                        onChange={(e) => setReviewReason(e.target.value)}
                        placeholder="请说明不满意的具体原因或补充新线索……"
                        className="w-full resize-none rounded-xl border border-[#DADCE0] bg-white p-3 text-[16px] leading-6 focus:border-[#1A73E8] focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <SecondaryButton
                          onClick={() => setReviewOpen(false)}
                          className="h-10 px-4 text-[14px]"
                        >
                          取消
                        </SecondaryButton>
                        <button
                          type="button"
                          onClick={handleReviewSubmit}
                          disabled={submittingReview}
                          className="inline-flex h-10 items-center justify-center rounded-full bg-[#C5221F] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#A50E0E] disabled:opacity-60"
                        >
                          {submittingReview ? '提交中…' : '提交复核申请'}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* 2-col summary card */}
        <section className="rounded-2xl border border-[#DADCE0] bg-white p-4">
          <h3 className="text-[15px] font-medium text-[#202124]">案件摘要</h3>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-[14px]">
            <div>
              <dt className="text-[12px] text-[#5F6368]">涉及商家</dt>
              <dd className="mt-0.5 font-medium text-[#202124]">
                {caseItem.respondentName}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#5F6368]">诉求金额</dt>
              <dd className="tabular-nums mt-0.5 font-medium text-[#202124]">
                {formatCurrency(caseItem.claimAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#5F6368]">问题类型</dt>
              <dd className="mt-0.5 text-[#202124]">{caseItem.category}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#5F6368]">发生日期</dt>
              <dd className="tabular-nums mt-0.5 text-[#202124]">
                {caseItem.incidentDate}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[12px] text-[#5F6368]">
                投诉人（已脱敏保护）
              </dt>
              <dd className="tabular-nums mt-0.5 text-[#202124]">
                {caseItem.complainantName} · {maskPhone(caseItem.complainantPhone)}
              </dd>
            </div>
          </dl>

          {/* Collapsible full narrative & evidence */}
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            aria-expanded={detailsOpen}
            className="mt-3 flex min-h-[44px] w-full items-center justify-between border-t border-[#E8EAED] pt-3 text-[14px] font-medium text-[#1A73E8]"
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
            <div className="mt-3 space-y-4 border-t border-[#E8EAED] pt-3">
              <div>
                <div className="text-[12px] text-[#5F6368]">投诉经过</div>
                <p className="mt-1 text-[14px] leading-6 text-[#202124]">
                  {caseItem.description}
                </p>
              </div>
              <div>
                <div className="text-[12px] text-[#5F6368]">投诉诉求</div>
                <p className="mt-1 text-[14px] leading-6 text-[#202124]">
                  {caseItem.demands}
                </p>
              </div>
              {caseItem.evidences.length > 0 && (
                <div>
                  <div className="mb-2 text-[12px] text-[#5F6368]">
                    已提交凭证
                  </div>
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

        {/* CaseTimeline */}
        <section className="rounded-2xl border border-[#DADCE0] bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[15px] font-medium text-[#202124]">办理进度</h3>
            <span className="text-[12px] text-[#5F6368]">
              含 <span className="rounded bg-[#E8F0FE] px-1 text-[#1A73E8]">商</span> 标记为企业答辩
            </span>
          </div>
          <CaseTimeline nodes={caseItem.timeline} />
        </section>
      </div>
    </MobileShell>
  );
}
