import { type ReactNode, useId, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Handshake,
  Inbox,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ENTERPRISE_PERSPECTIVE_ALL } from '../services/mockCases';
import { useEnterpriseStore } from '../store/useEnterpriseStore';
import type { InboxNavKey } from '../types/enterprise';
import { cn } from '../utils/cn';
import { Button } from './ui/Button';
import { DemoBanner } from './ui/DemoBanner';

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const navLayoutId = useId();
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 300, damping: 32, restDelta: 0.001 });

  const {
    cases,
    merchants,
    selectedMerchant,
    initialized,
    activeNav,
    searchQuery,
    setSelectedMerchant,
    setActiveNav,
    setSearchQuery,
    resetDemo,
  } = useEnterpriseStore();
  const [resetting, setResetting] = useState(false);

  const totalCount = cases.length;
  const pendingCount = cases.filter((c) => c.status === '待处理').length;
  const negotiatingCount = cases.filter((c) => c.status === '协商中').length;
  const closedCount = cases.filter((c) => c.status === '已和解' || c.status === '未达成').length;

  const isDetailRoute = location.pathname.startsWith('/respond/');
  const isDashboardRoute = location.pathname.startsWith('/dashboard');

  const navItems: Array<{
    key: InboxNavKey;
    label: string;
    count?: number;
    icon: typeof Inbox;
  }> = [
    { key: 'all', label: '全部反馈', count: totalCount, icon: Inbox },
    { key: 'pending', label: '待我响应', count: pendingCount, icon: Clock },
    { key: 'negotiating', label: '协商中', count: negotiatingCount, icon: Handshake },
    { key: 'closed', label: '已完结', count: closedCount, icon: CheckCircle2 },
    { key: 'dashboard', label: '运营看板', icon: BarChart3 },
  ];

  const handleNavSelect = (key: InboxNavKey) => {
    setActiveNav(key);
    if (key === 'dashboard') {
      navigate('/dashboard');
      return;
    }
    if (isDetailRoute || isDashboardRoute) {
      navigate('/');
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if ((isDetailRoute || isDashboardRoute) && value.trim().length > 0) {
      setActiveNav('all');
      navigate('/');
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemo();
      toast.success('已重置企业协商演示数据');
      if (isDetailRoute) {
        navigate('/');
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col awwwards-canvas text-ink">
      {!prefersReduced && (
        <motion.div
          style={{ scaleX }}
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-ink pointer-events-none"
        />
      )}
      <DemoBanner
        rightSlot={
          <span className="font-num tabular-nums">
            游客 — 企业直连协商模式 · 全量模拟演示
          </span>
        }
      />

      <header className="sticky top-0 z-30 h-[60px] shrink-0 glass-topbar px-4 sm:px-6">
        <div className="max-w-[1600px] mx-auto h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 h-full shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveNav('all');
                navigate('/');
              }}
              className="group flex items-center gap-2.5 text-left rounded-md py-1 transition-opacity duration-[150ms]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md btn-luminous-primary transition-transform duration-200 group-hover:scale-[1.04]">
                <ShieldCheck className="h-4.5 w-4.5 text-surface" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <span className="block text-[15px] font-semibold text-ink whitespace-nowrap">
                  海州旅企 · 协商工作台
                </span>
                <span className="block text-[11px] font-mono-code text-ink-3 tracking-tight">
                  CONSUMER RESOLUTION
                </span>
              </div>
            </button>

            <nav aria-label="企业工作台导航" className="hidden lg:flex items-center gap-1 rounded-md inset-well p-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.key === 'dashboard'
                    ? isDashboardRoute
                    : !isDetailRoute && !isDashboardRoute && activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavSelect(item.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'relative h-8 px-2.5 rounded-sm inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap transition-colors duration-[150ms]',
                      isActive ? 'text-surface font-semibold' : 'text-ink-2 hover:text-ink',
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`ent-nav-pill-${navLayoutId}`}
                        transition={
                          prefersReduced
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 480, damping: 36 }
                        }
                        className="absolute inset-0 rounded-sm bg-ink shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="relative z-10">{item.label}</span>
                    {item.count !== undefined &&
                      (!initialized ? (
                        <span
                          aria-hidden="true"
                          className="relative z-10 ml-0.5 inline-block h-4 w-5 rounded-full bg-line animate-pulse"
                        />
                      ) : (
                        <span
                          className={cn(
                            'relative z-10 ml-0.5 inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-xs px-1 text-[11.5px] font-mono-code tabular-nums',
                            isActive
                              ? 'bg-surface/20 text-surface'
                              : 'bg-surface text-ink-2 border border-line',
                          )}
                        >
                          {item.count}
                        </span>
                      ))}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden md:flex flex-1 max-w-[280px] min-w-[150px]">
            <div className="flex items-center h-9 w-full rounded-sm inset-well px-3 transition-[background,border-color,box-shadow] duration-[150ms] focus-within:border-ink focus-within:bg-surface">
              <Search className="h-4 w-4 text-ink-2 shrink-0 mr-2" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="搜索编号、事项或商家..."
                aria-label="搜索客诉工单"
                className="w-full bg-transparent text-[13px] text-ink placeholder:text-ink-3 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清空搜索"
                  className="ml-1.5 p-1 rounded-xs text-ink-2 hover:bg-line"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="hidden xl:flex items-center gap-1.5 rounded-sm border border-line bg-surface px-2.5 h-9 text-[13px] text-ink">
              <Building2 className="h-3.5 w-3.5 text-ink shrink-0" aria-hidden="true" />
              <select
                aria-label="切换入驻商家视角"
                value={selectedMerchant}
                onChange={(e) => setSelectedMerchant(e.target.value)}
                className="bg-transparent text-[13px] font-medium text-ink max-w-[175px] focus:outline-none cursor-pointer"
              >
                <option value={ENTERPRISE_PERSPECTIVE_ALL}>全部入驻商家（演示）</option>
                {merchants.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <Button
              variant="secondary"
              size="md"
              onClick={handleResetDemo}
              loading={resetting}
              title="重置全部模拟协商状态"
              leftIcon={<RotateCcw className="h-3.5 w-3.5 text-ink-2" />}
            >
              重置演示
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-5 sm:px-6 py-3.5">
        {children}
      </main>
    </div>
  );
}
