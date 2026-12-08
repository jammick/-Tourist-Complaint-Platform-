import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Copy } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MobileShell } from '../components/MobileShell';
import { Button } from '../components/ui/Button';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { useComplaintStore } from '../store/useComplaintStore';

const NEXT_STEPS = [
  { step: '01', label: '已提交投诉并加密建档', active: true },
  { step: '02', label: '2 个工作日内告知是否受理', active: false },
  { step: '03', label: '调查核实与组织双方调解', active: false },
  { step: '04', label: '办结归档与满意度回访', active: false },
];

export function ComplaintSuccessPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const caseItem = useComplaintStore((s) =>
    s.cases.find((item) => item.id === id),
  );

  const displayId = caseItem?.id ?? id ?? 'HZ-2026-000000';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayId);
      toast.success('投诉编号已复制');
    } catch {
      toast.success(`已选中编号：${displayId}`);
    }
  };

  return (
    <MobileShell title="提交回执" showBack backTo="/">
      <div className="space-y-4 pt-1">
        {/* Deep Coastal Confirmation Hero */}
        <motion.section
          initial={prefersReduced ? false : { scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="hero-coastal-dark rounded-2xl p-5 text-center"
        >
          <div className="pointer-events-none absolute inset-0 opacity-30">
            <HaizhouCoastalPanorama />
          </div>
          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full glass-pill-dark text-teal-line">
              <CheckCircle2 className="h-8 w-8" strokeWidth={2.2} />
            </div>
            <h2 className="mt-3 text-[22px] font-bold leading-7 text-surface">
              投诉已正式提交
            </h2>
            <p className="mt-1.5 max-w-[320px] text-[14.5px] leading-[1.65] text-brand-100/90">
              受理部门将在 <strong className="font-semibold text-surface">2 个工作日内</strong> 完成审核，并通过短信告知受理结果。
            </p>
          </div>
        </motion.section>

        {/* Double-Bezel Monospace Case ID Card */}
        <div className="bento-shell">
          <section className="bento-card p-4">
            <div className="text-[13px] font-medium text-ink-2">电子回执投诉编号</div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-code text-[22px] font-bold tracking-wide text-brand-700">
                {displayId}
              </span>
              <Button
                variant="secondary"
                size="md"
                onClick={handleCopy}
                leftIcon={<Copy className="h-4 w-4 text-brand-600" />}
              >
                复制编号
              </Button>
            </div>
            <p className="mt-2 text-[13px] leading-5 text-ink-2">
              请保存此编号，后续可在“查询办理进度”页随时查看处理详情。
            </p>
          </section>
        </div>

        {/* Plain-language department preview */}
        {caseItem && (
          <div className="bento-shell">
            <section className="bento-card p-4">
              <div className="text-[13px] font-medium text-brand-700">由哪个部门处理</div>
              <div className="mt-1 text-[16px] font-semibold text-ink">
                {caseItem.departmentName}
              </div>
              <p className="mt-1 text-[14px] leading-6 text-ink-2">
                {caseItem.departmentReason}
              </p>
              <div className="font-num tabular-nums mt-2.5 border-t border-line pt-2.5 text-[14px] text-ink-2">
                咨询电话：{caseItem.departmentPhone}
              </div>
            </section>
          </div>
        )}

        {/* Next-steps 4-stage preview */}
        <div className="bento-shell">
          <section className="bento-card p-4">
            <h3 className="text-[14px] font-semibold text-ink mb-3">接下来会发生什么</h3>
            <ol className="space-y-2.5">
              {NEXT_STEPS.map((st) => (
                <li key={st.step} className="flex items-center gap-3">
                  <span
                    className={
                      st.active
                        ? 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[12px] font-num font-semibold text-surface'
                        : 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full inset-well text-[12px] font-num font-medium text-ink-2'
                    }
                  >
                    {st.step}
                  </span>
                  <span
                    className={
                      st.active
                        ? 'text-[14px] font-semibold text-ink'
                        : 'text-[14px] text-ink-2'
                    }
                  >
                    {st.label}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Actions */}
        <div className="space-y-3 pt-1">
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate(`/case/${displayId}`)}
            className="w-full"
          >
            查看办理进度
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate('/')}
            className="w-full"
          >
            返回首页
          </Button>
        </div>
      </div>
    </MobileShell>
  );
}
