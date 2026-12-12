import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MobileShell } from '../components/MobileShell';
import { Button } from '../components/ui/Button';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DemoBadge } from '../components/ui/DemoBanner';
import { DEMO_SCENARIOS } from '../services/mockData';
import { resetTouristDemoBackend } from '../services/complaintService';
import { useComplaintStore } from '../store/useComplaintStore';
import type { DemoScenario } from '../types/complaint';
import { cn } from '../utils/cn';

const GUIDE_ITEMS = [
  {
    code: '01.1',
    title: '提交后商家多久会响应？',
    body: '提交后将直达对应涉事企业协商工作台，企业需在 24 小时内首次响应并提出初步沟通或赔付方案。',
  },
  {
    code: '01.2',
    title: '一般多久能协商出结果？',
    body: '企业承诺 7 日内完成沟通与方案给出；事实清楚、诉求明确的消费纠纷通常在 1 至 3 日内即可达成和解。',
  },
  {
    code: '01.3',
    title: '建议提前准备哪些材料？',
    body: '订单截图、付款凭证、旅游合同、现场照片或与商家的聊天记录，能帮助商家更快核实账目并给出赔付方案。',
  },
  {
    code: '01.4',
    title: '个人隐私如何保护？',
    body: '您的姓名与手机号仅用于本案协商联系与短信通知，平台默认脱敏展示，不会向无关第三方公开。',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const draft = useComplaintStore((s) => s.draft);
  const applyScenarioToDraft = useComplaintStore((s) => s.applyScenarioToDraft);
  const resetDemoData = useComplaintStore((s) => s.resetDemoData);
  const [openGuideIdx, setOpenGuideIdx] = useState<number | null>(0);

  const hasDraft = Boolean(draft.narrative.trim() || draft.respondentName.trim());

  const handleSelectScenario = (scenario: DemoScenario) => {
    applyScenarioToDraft(scenario);
    toast.success(`已载入示例：${scenario.label}`);
    navigate('/complaint/new');
  };

  const handleResetDemo = async () => {
    await resetTouristDemoBackend();
    resetDemoData();
    toast.success('已恢复全部模拟案件与空白草稿');
  };

  const stagger = (idx: number) =>
    prefersReduced
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.36,
            delay: Math.min(idx * 0.06, 0.28),
            ease: [0.16, 1, 0.3, 1] as const,
          },
        };

  return (
    <MobileShell className="space-y-8 pb-10">
      {/* Swiss Editorial Masthead & Title */}
      <motion.section {...stagger(0)} className="space-y-4">
        <div className="flex items-center justify-between border-b border-ink pb-2.5 text-[11px] font-mono-code tracking-wider text-ink-2 uppercase">
          <span>[ HAIZHOU · CIVIC PORTAL ]</span>
          <span>34°36&apos;N / 119°13&apos;E</span>
        </div>

        <div className="space-y-2.5 pt-1">
          <h2 className="text-[28px] font-bold leading-[1.2] text-ink">
            海州市旅游投诉服务
          </h2>
          <p className="text-[15px] leading-[1.7] text-ink-2">
            覆盖海州区、云山区、滨湖区。一次说清消费纠纷，直达涉事企业在线协商、签署和解方案与全程进度追踪。
          </p>
        </div>

        {/* Pure Matte Obsidian Architectural Monolith (Polpharma × Kore.ai) */}
        <div className="hero-coastal-dark rounded-xl p-4">
          <div className="pointer-events-none absolute inset-0 opacity-75">
            <HaizhouCoastalPanorama />
          </div>
          <div className="relative z-10 grid grid-cols-3 divide-x divide-surface/15 text-left">
            <div className="pr-3">
              <div className="font-mono-code text-[10px] tracking-wider text-surface/55">
                RESPONSE SLA
              </div>
              <div className="mt-1 font-num text-[24px] font-light tracking-tight text-surface leading-none">
                24<span className="ml-0.5 text-[12px] font-normal text-surface/75">h</span>
              </div>
              <div className="mt-1.5 text-[12px] text-surface/70">首次响应</div>
            </div>

            <div className="px-3">
              <div className="font-mono-code text-[10px] tracking-wider text-surface/55">
                NEGOTIATION
              </div>
              <div className="mt-1 font-num text-[24px] font-light tracking-tight text-surface leading-none">
                07<span className="ml-0.5 text-[12px] font-normal text-surface/75">日</span>
              </div>
              <div className="mt-1.5 text-[12px] text-surface/70">协商解决</div>
            </div>

            <div className="pl-3">
              <div className="font-mono-code text-[10px] tracking-wider text-surface/55">
                TRACEABLE
              </div>
              <div className="mt-1 font-num text-[24px] font-light tracking-tight text-surface leading-none">
                100<span className="ml-0.5 text-[12px] font-normal text-surface/75">%</span>
              </div>
              <div className="mt-1.5 text-[12px] text-surface/70">全程可查</div>
            </div>
          </div>
        </div>

        {/* Paired Serif-Health Solid Black + Hairline Outline CTAs */}
        <div className="grid grid-cols-1 gap-2.5 pt-1" aria-label="主要服务入口">
          <button
            type="button"
            onClick={() => navigate('/complaint/new')}
            className="group flex min-h-[56px] w-full items-center justify-between rounded-lg bg-ink px-5 py-3.5 text-left text-surface transition-[background-color,transform] duration-200 hover:bg-brand-500 active:scale-[0.985]"
          >
            <span className="flex items-center gap-2.5">
              <span className="text-[16px] font-semibold tracking-wide">我要发起投诉</span>
              {hasDraft && (
                <span className="rounded-xs border border-surface/30 bg-surface/10 px-1.5 py-0.5 font-mono-code text-[11px] text-surface">
                  DRAFT
                </span>
              )}
            </span>
            <ArrowUpRight
              className="h-5 w-5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.8}
            />
          </button>

          <button
            type="button"
            onClick={() => navigate('/query')}
            className="group flex min-h-[54px] w-full items-center justify-between rounded-lg border border-ink bg-surface px-5 py-3 text-left text-ink transition-[background-color,color,transform] duration-200 hover:bg-ink hover:text-surface active:scale-[0.985]"
          >
            <span className="flex items-center gap-2 text-[16px] font-semibold">
              <Search className="h-4.5 w-4.5" strokeWidth={1.8} />
              <span>查询办理进度与签协议</span>
            </span>
            <ArrowRight
              className="h-4.5 w-4.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1"
              strokeWidth={1.8}
            />
          </button>
        </div>
      </motion.section>

      {/* 197 Historias Ilustradas Hairline Scenario Ledger */}
      <motion.section
        {...stagger(1)}
        aria-label="快速体验典型场景"
        className="space-y-3"
      >
        <div className="flex items-baseline justify-between">
          <div>
            <span className="font-mono-code text-[11px] text-ink-3 tracking-wider">
              02 / SCENARIOS
            </span>
            <h2 className="text-[16px] font-semibold text-ink">
              典型维权场景一键填入
            </h2>
          </div>
          <DemoBadge />
        </div>

        <div className="border-y border-ink/90 divide-y divide-line">
          {DEMO_SCENARIOS.map((scenario, idx) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => handleSelectScenario(scenario)}
              className="group flex min-h-[74px] w-full items-start justify-between gap-3.5 py-4 px-1 text-left transition-colors duration-150 hover:bg-subtle/80 active:bg-subtle"
            >
              <span className="font-mono-code text-[12px] font-semibold text-ink-3 pt-0.5 shrink-0">
                0{idx + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15.5px] font-semibold leading-6 text-ink group-hover:underline underline-offset-4">
                  {scenario.label}
                </span>
                <span className="mt-1 line-clamp-2 text-[13.5px] leading-5 text-ink-2">
                  {scenario.subtitle}
                </span>
              </span>
              <ArrowUpRight className="mt-1 h-4.5 w-4.5 shrink-0 text-ink-3 transition-[color,transform] duration-200 group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          ))}
        </div>
      </motion.section>

      {/* Polpharma × Serif Health Decimal-Indexed Accordion */}
      <motion.section {...stagger(2)} className="space-y-3">
        <div>
          <span className="font-mono-code text-[11px] text-ink-3 tracking-wider">
            03 / GUIDELINES
          </span>
          <h2 className="text-[16px] font-semibold text-ink">
            直连协商须知与服务时限
          </h2>
        </div>

        <div className="border-y border-line divide-y divide-line">
          {GUIDE_ITEMS.map((item, idx) => {
            const isOpen = openGuideIdx === idx;
            return (
              <div key={item.code}>
                <button
                  type="button"
                  onClick={() => setOpenGuideIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 py-3 text-left transition-colors duration-150 hover:text-ink"
                >
                  <span className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono-code text-[11.5px] text-ink-3 shrink-0">
                      {item.code}
                    </span>
                    <span className="text-[14.5px] font-medium text-ink">
                      {item.title}
                    </span>
                  </span>
                  <Plus
                    className={cn(
                      'h-4 w-4 shrink-0 text-ink-2 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
                      isOpen && 'rotate-45 text-ink',
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-4 pl-9 pr-2 text-[14px] leading-[1.7] text-ink-2">
                        {item.body}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* IDENTIA-Style Minimal Compliance Footer */}
      <motion.footer
        {...stagger(3)}
        className="flex items-center justify-between gap-3 border-t border-line pt-4 text-[12px] text-ink-3"
      >
        <div className="font-mono-code">
          HAIZHOU CONSUMER SERVICE · DEMO
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleResetDemo}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
        >
          重置演示
        </Button>
      </motion.footer>
    </MobileShell>
  );
}
