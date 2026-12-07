import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MobileShell } from '../components/MobileShell';
import { DEMO_SCENARIOS } from '../services/mockData';
import { useComplaintStore } from '../store/useComplaintStore';
import type { DemoScenario } from '../types/complaint';
import { cn } from '../utils/cn';

const GUIDE_ITEMS = [
  {
    title: '什么时候会告知是否受理？',
    body: '提交后由对应区域的文旅部门在 2 个工作日内完成审核，并通过短信告知您受理结果或需要补充的材料。',
  },
  {
    title: '一般多久能处理完？',
    body: '正式受理后最长 60 日内办结；事实清楚、诉求明确的常见纠纷通常在 5 至 15 个工作日内完成调解。',
  },
  {
    title: '建议提前准备哪些材料？',
    body: '订单截图、付款凭证、旅游合同、现场照片或与商家的聊天记录，能帮助承办人员更快核实情况。',
  },
  {
    title: '个人隐私如何保护？',
    body: '您的姓名与手机号仅用于受理联系与进度通知，不对涉事商家以外的第三方公开，页面默认脱敏展示。',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const draft = useComplaintStore((s) => s.draft);
  const applyScenarioToDraft = useComplaintStore((s) => s.applyScenarioToDraft);
  const resetDemoData = useComplaintStore((s) => s.resetDemoData);
  const [guideOpen, setGuideOpen] = useState(false);

  const hasDraft = Boolean(draft.narrative.trim() || draft.respondentName.trim());

  const handleSelectScenario = (scenario: DemoScenario) => {
    applyScenarioToDraft(scenario);
    toast.success(`已载入示例：${scenario.label}`);
    navigate('/complaint/new');
  };

  const handleResetDemo = () => {
    resetDemoData();
    toast.success('已恢复全部 10 条模拟案件与空白草稿');
  };

  return (
    <MobileShell className="space-y-6 pb-8">
      {/* Clean Google-style service header */}
      <section className="pt-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FE] px-3 py-1 text-[12px] font-medium text-[#1A73E8]">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          <span>海州市文旅统一服务窗口</span>
        </div>
        <h1 className="mt-3 text-[24px] font-medium leading-[1.3] text-[#202124]">
          海州市旅游投诉服务
        </h1>
        <p className="mt-1.5 text-[14px] leading-6 text-[#5F6368]">
          覆盖海州区、云山区、滨湖区。在线提交纠纷线索，随时查看由哪个部门处理及最新办理进度。
        </p>
      </section>

      {/* Two primary crisp 1px #DADCE0 action cards */}
      <section aria-label="主要服务入口" className="grid grid-cols-1 gap-3">
        <button
          type="button"
          onClick={() => navigate('/complaint/new')}
          className="group flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-[#DADCE0] bg-white px-4 py-4 text-left transition-colors hover:border-[#1A73E8] hover:bg-[#F8F9FA] active:bg-[#E8F0FE]/50"
        >
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8]">
            <FilePlus2 className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[17px] font-medium leading-6 text-[#202124]">
              我要投诉
              {hasDraft && (
                <span className="rounded bg-[#E8F0FE] px-1.5 py-0.5 text-[11px] font-medium text-[#1A73E8]">
                  有未提交草稿
                </span>
              )}
            </span>
            <span className="mt-0.5 block text-[13px] leading-5 text-[#5F6368]">
              三步填写经过与举证材料，自动保存草稿
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-[#5F6368] transition-transform group-hover:translate-x-0.5"
            strokeWidth={2}
          />
        </button>

        <button
          type="button"
          onClick={() => navigate('/query')}
          className="group flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-[#DADCE0] bg-white px-4 py-4 text-left transition-colors hover:border-[#1A73E8] hover:bg-[#F8F9FA] active:bg-[#E8F0FE]/50"
        >
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F1F3F4] text-[#202124]">
            <Search className="h-6 w-6" strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-medium leading-6 text-[#202124]">
              查询办理进度
            </span>
            <span className="mt-0.5 block text-[13px] leading-5 text-[#5F6368]">
              查受理状态、签调解协议书或评价办结结果
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-[#5F6368] transition-transform group-hover:translate-x-0.5"
            strokeWidth={2}
          />
        </button>
      </section>

      {/* 3 quick demo scenario rows */}
      <section aria-label="快速体验典型场景" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[14px] font-medium text-[#202124]">
            常见投诉场景一键填入
          </h2>
          <span className="text-[12px] text-[#5F6368]">演示模拟</span>
        </div>

        <div className="divide-y divide-[#E8EAED] overflow-hidden rounded-2xl border border-[#DADCE0] bg-white">
          {DEMO_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => handleSelectScenario(scenario)}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8F9FA] active:bg-[#E8F0FE]/60"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-6 text-[#202124]">
                  {scenario.label}
                </span>
                <span className="mt-0.5 block truncate text-[13px] leading-5 text-[#5F6368]">
                  {scenario.subtitle}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#5F6368]" />
            </button>
          ))}
        </div>
      </section>

      {/* Collapsible 维权须知 */}
      <section className="overflow-hidden rounded-2xl border border-[#DADCE0] bg-white">
        <button
          type="button"
          onClick={() => setGuideOpen((prev) => !prev)}
          aria-expanded={guideOpen}
          className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#F8F9FA]"
        >
          <span className="text-[15px] font-medium text-[#202124]">
            维权须知与办理时限
          </span>
          <ChevronDown
            className={cn(
              'h-5 w-5 text-[#5F6368] transition-transform duration-200',
              guideOpen && 'rotate-180',
            )}
          />
        </button>

        {guideOpen && (
          <div className="space-y-3 border-t border-[#E8EAED] px-4 py-3.5">
            {GUIDE_ITEMS.map((item) => (
              <div key={item.title} className="space-y-0.5">
                <h3 className="text-[14px] font-medium text-[#202124]">
                  {item.title}
                </h3>
                <p className="text-[13px] leading-6 text-[#5F6368]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Subtle demo reset footer */}
      <footer className="flex items-center justify-between border-t border-[#E8EAED] pt-4 text-[12px] text-[#5F6368]">
        <span>海州市文化和旅游局（模拟试点）</span>
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>重置演示数据</span>
        </button>
      </footer>
    </MobileShell>
  );
}
