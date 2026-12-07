import { CheckCircle2, Copy } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MobileShell } from '../components/MobileShell';
import { PrimaryButton, SecondaryButton } from '../components/PrimaryButton';
import { useComplaintStore } from '../store/useComplaintStore';

export function ComplaintSuccessPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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
    <MobileShell title="提交成功" showBack backTo="/">
      <div className="space-y-6 pt-4">
        {/* Clean confirmation header */}
        <section className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F4EA] text-[#137333]">
            <CheckCircle2 className="h-8 w-8" strokeWidth={2} />
          </div>
          <h2 className="mt-4 text-[20px] font-medium leading-7 text-[#202124]">
            投诉已提交
          </h2>
          <p className="mt-1.5 max-w-[300px] text-[14px] leading-6 text-[#5F6368]">
            受理部门将在 <strong className="font-medium text-[#202124]">2 个工作日内</strong> 完成审核，并通过短信告知受理结果。
          </p>
        </section>

        {/* Monospace case ID + copy button */}
        <section className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4">
          <div className="text-[12px] text-[#5F6368]">投诉编号</div>
          <div className="mt-1.5 flex items-center justify-between gap-3">
            <span className="font-mono-code text-[20px] font-semibold tracking-wide text-[#202124]">
              {displayId}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 text-[14px] font-medium text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
            >
              <Copy className="h-4 w-4" />
              <span>复制</span>
            </button>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-[#5F6368]">
            请保存此编号，后续可在“查询办理进度”页随时查看处理详情。
          </p>
        </section>

        {/* Plain-language department preview */}
        {caseItem && (
          <section className="rounded-2xl border border-[#DADCE0] bg-white p-4">
            <div className="text-[12px] font-medium text-[#5F6368]">
              由哪个部门处理
            </div>
            <div className="mt-1 text-[15px] font-medium text-[#202124]">
              {caseItem.departmentName}
            </div>
            <p className="mt-1 text-[13px] leading-6 text-[#5F6368]">
              {caseItem.departmentReason}
            </p>
            <div className="tabular-nums mt-2.5 border-t border-[#E8EAED] pt-2.5 text-[13px] text-[#5F6368]">
              咨询电话：{caseItem.departmentPhone}
            </div>
          </section>
        )}

        {/* Actions */}
        <div className="space-y-3 pt-2">
          <PrimaryButton onClick={() => navigate(`/case/${displayId}`)}>
            查看办理进度
          </PrimaryButton>
          <SecondaryButton
            onClick={() => navigate('/')}
            className="w-full"
          >
            返回首页
          </SecondaryButton>
        </div>
      </div>
    </MobileShell>
  );
}
