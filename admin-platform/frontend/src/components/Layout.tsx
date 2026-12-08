import { useId, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BarChart3,
  Check,
  ChevronDown,
  Compass,
  FileText,
  RotateCcw,
  Search,
  UserCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { UserRole } from '../types/case';
import { cn } from '../utils/cn';
import { CommandPalette } from './CommandPalette';
import { Button } from './ui/Button';
import { DemoBanner } from './ui/DemoBanner';

const ROLES: { value: UserRole; desc: string }[] = [
  { value: '受理员', desc: '初审、管辖核定与分派' },
  { value: '承办员', desc: '调查取证、调解与结案移送' },
  { value: '督办领导', desc: '只读驾驶舱与批示督办' },
];

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navLayoutId = useId();
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 300, damping: 32, restDelta: 0.001 });

  const role = useAppStore((s) => s.role);
  const setRole = useAppStore((s) => s.setRole);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);
  const setCmdOpen = useAppStore((s) => s.setCmdOpen);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const isResetting = useAppStore((s) => s.isResetting);

  const handleReset = async () => {
    await resetDemoData();
    toast.success('已重置全部 12 条海州演示案件数据');
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (value.trim() && location.pathname !== '/cases') {
      navigate('/cases');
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
      {/* NFR-08 演示标识 */}
      <DemoBanner rightSlot="海州市文旅投诉协同处理平台 · 管理端" />

      {/* 62px Frosted Glass Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-[62px] shrink-0 glass-topbar px-4 sm:px-6">
        <div className="max-w-[1600px] mx-auto h-full flex items-center justify-between gap-4">
          {/* Left: Brand Lockup + Spring Pill Nav */}
          <div className="flex items-center gap-5 h-full shrink-0">
            <button
              type="button"
              onClick={() => navigate('/cases')}
              className="group flex items-center gap-2.5 rounded-md py-1 text-left transition-opacity duration-[150ms]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-md btn-luminous-primary font-semibold text-[15px] transition-transform duration-200 group-hover:scale-[1.04]">
                <Compass className="h-4.5 w-4.5 text-surface" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <span className="block text-[15px] font-semibold text-ink whitespace-nowrap">
                  海州文旅投诉协同台
                </span>
                <span className="block text-[11px] font-mono-code text-ink-3">
                  HAIZHOU CIVIC COMMAND
                </span>
              </div>
            </button>

            <nav aria-label="主导航" className="flex items-center gap-1 rounded-md inset-well p-1">
              {[
                { to: '/cases', label: '案件中心', icon: FileText },
                { to: '/dashboard', label: '数据概览', icon: BarChart3 },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <NavLink
                    key={nav.to}
                    to={nav.to}
                    className={({ isActive }) =>
                      cn(
                        'relative h-8 px-3.5 rounded-sm inline-flex items-center gap-1.5 text-[13.5px] whitespace-nowrap transition-colors duration-[150ms]',
                        isActive
                          ? 'text-surface font-semibold'
                          : 'text-ink-2 hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={`admin-nav-pill-${navLayoutId}`}
                            transition={
                              prefersReduced
                                ? { duration: 0.01 }
                                : { type: 'spring', stiffness: 480, damping: 36 }
                            }
                            className="absolute inset-0 rounded-sm bg-ink shadow-xs"
                            aria-hidden="true"
                          />
                        )}
                        <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="relative z-10">{nav.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Center: Recessed Search Bar with non-wrapping Ctrl K keycap */}
          <div className="hidden md:flex flex-1 justify-center max-w-[440px]">
            <div className="relative flex h-9 w-full items-center rounded-sm inset-well px-3 transition-[background,border-color,box-shadow] duration-[150ms] focus-within:border-brand-500 focus-within:bg-surface focus-within:shadow-[0_0_0_3px_rgba(21,94,170,0.12)]">
              <Search className="h-4 w-4 text-ink-2 shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchQuery('');
                    searchInputRef.current?.blur();
                  }
                }}
                placeholder="搜索编号、企业、区县或概要..."
                aria-label="搜索投诉案件"
                className="mx-2.5 w-full bg-transparent text-[13.5px] text-ink placeholder:text-ink-3 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清空搜索"
                  className="rounded-xs p-1 text-ink-2 hover:bg-line"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  title="打开快捷检索 (Ctrl+K)"
                  className="shrink-0"
                >
                  <kbd className="inline-flex items-center whitespace-nowrap rounded-xs border border-line-strong bg-surface shadow-2xs px-1.5 py-0.5 text-[12px] font-mono-code leading-none text-ink-2 hover:border-brand-400 hover:text-brand-700">
                    Ctrl K
                  </kbd>
                </button>
              )}
            </div>
          </div>

          {/* Right: Role Switcher + Reset Button */}
          <div className="flex items-center gap-2 shrink-0">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-2 rounded-sm btn-porcelain-secondary px-3 text-[13px] font-medium whitespace-nowrap"
                >
                  <UserCircle2 className="h-4 w-4 text-brand-600 shrink-0" />
                  <span>{role}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-2 shrink-0" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 w-64 bento-shell"
                >
                  <div className="bento-card p-1.5">
                    <div className="px-2.5 py-1.5 text-[12px] font-semibold text-ink-2">
                      切换演示身份视角
                    </div>
                    {ROLES.map((item) => (
                      <DropdownMenu.Item
                        key={item.value}
                        onSelect={() => {
                          setRole(item.value);
                          toast.info(`已切换当前身份为「${item.value}」`);
                        }}
                        className="flex cursor-pointer items-start justify-between gap-2 rounded-sm px-2.5 py-2 text-left outline-none hover:bg-subtle focus:bg-brand-50"
                      >
                        <div>
                          <div className="text-[14px] font-semibold text-ink">{item.value}</div>
                          <div className="text-[12px] text-ink-2">{item.desc}</div>
                        </div>
                        {role === item.value && (
                          <Check className="mt-0.5 h-4 w-4 text-brand-600 shrink-0" />
                        )}
                      </DropdownMenu.Item>
                    ))}
                  </div>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            <Button
              variant="secondary"
              size="md"
              onClick={handleReset}
              loading={isResetting}
              title="重置全部演示数据"
              leftIcon={<RotateCcw className="h-3.5 w-3.5 text-ink-2" />}
            >
              <span className="hidden sm:inline">重置演示</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Container (max-w-1600px, zero horizontal overflow) */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-5 sm:px-6 py-4">
        <Outlet />
      </main>

      <CommandPalette />
    </div>
  );
}
