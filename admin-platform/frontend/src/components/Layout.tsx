import { useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BarChart3,
  Check,
  ChevronDown,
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

const ROLES: { value: UserRole; desc: string }[] = [
  { value: '受理员', desc: '初审、管辖核定与分派' },
  { value: '承办员', desc: '调查取证、调解与结案移送' },
  { value: '督办领导', desc: '只读驾驶舱与批示督办' },
];

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#202124]">
      {/* Top 28px understated demo environment strip */}
      <div className="h-[28px] shrink-0 border-b border-[#E8EAED] bg-[#F1F3F4] px-4 sm:px-6 flex items-center justify-between text-[12px] text-[#5F6368]">
        <div className="flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#1A73E8]" aria-hidden="true" />
          <span>演示环境 · 数据为模拟</span>
        </div>
        <span className="hidden sm:inline text-[#5F6368]">
          海州市文旅投诉协同处理平台 · 管理端
        </span>
      </div>

      {/* 64px Google Classic Top Horizontal Navigation Bar (No Left Sidebar) */}
      <header className="sticky top-0 z-30 h-[64px] shrink-0 bg-white border-b border-[#E8EAED] px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto h-full flex items-center justify-between gap-4">
          {/* Left: Brand Lockup + Inline Horizontal Top Tabs */}
          <div className="flex items-center gap-6 h-full shrink-0">
            <button
              type="button"
              onClick={() => navigate('/cases')}
              className="flex items-center gap-2.5 rounded-lg py-1 text-left hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A73E8] text-white font-semibold text-[15px]">
                海
              </span>
              <span className="text-[17px] font-medium text-[#202124] whitespace-nowrap">
                海州文旅投诉
              </span>
            </button>

            <nav aria-label="主导航" className="flex items-center gap-1 h-full">
              <NavLink
                to="/cases"
                className={({ isActive }) =>
                  cn(
                    'relative h-full px-3.5 inline-flex items-center gap-2 text-[14px] whitespace-nowrap transition-colors',
                    isActive
                      ? 'text-[#1A73E8] font-medium'
                      : 'text-[#5F6368] hover:text-[#202124]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>案件中心</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[3px] rounded-t-full bg-[#1A73E8]" />
                    )}
                  </>
                )}
              </NavLink>

              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  cn(
                    'relative h-full px-3.5 inline-flex items-center gap-2 text-[14px] whitespace-nowrap transition-colors',
                    isActive
                      ? 'text-[#1A73E8] font-medium'
                      : 'text-[#5F6368] hover:text-[#202124]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <BarChart3 className="h-4 w-4 shrink-0" />
                    <span>数据概览</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-3 right-3 h-[3px] rounded-t-full bg-[#1A73E8]" />
                    )}
                  </>
                )}
              </NavLink>
            </nav>
          </div>

          {/* Center: Compact Google Pill Search Bar */}
          <div className="hidden md:flex flex-1 justify-center max-w-[460px]">
            <div className="relative flex h-10 w-full items-center rounded-full bg-[#F1F3F4] px-3.5 transition-all focus-within:bg-white focus-within:shadow-[0_1px_6px_rgba(32,33,36,0.22)]">
              <Search className="h-4 w-4 text-[#5F6368] shrink-0" />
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
                className="mx-2.5 w-full bg-transparent text-[14px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清空搜索"
                  className="rounded-full p-1 text-[#5F6368] hover:bg-[#E8EAED]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  title="打开快捷检索 (Ctrl+K)"
                  className="inline-flex items-center rounded border border-[#DADCE0] bg-white px-1.5 py-0.5 text-[11px] text-[#5F6368] hover:bg-[#F8F9FA]"
                >
                  Ctrl K
                </button>
              )}
            </div>
          </div>

          {/* Right: Role Switcher + Subtle Reset Button */}
          <div className="flex items-center gap-2 shrink-0">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DADCE0] bg-white px-3 text-[13px] font-medium text-[#202124] hover:bg-[#F1F3F4] transition-colors cursor-pointer"
                >
                  <UserCircle2 className="h-4 w-4 text-[#1A73E8]" />
                  <span>{role}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#5F6368]" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 w-56 rounded-xl border border-[#DADCE0] bg-white p-1.5 shadow-[0_6px_18px_rgba(32,33,36,0.16)]"
                >
                  <div className="px-2.5 py-1.5 text-[12px] font-medium text-[#5F6368]">
                    切换演示身份
                  </div>
                  {ROLES.map((item) => (
                    <DropdownMenu.Item
                      key={item.value}
                      onSelect={() => {
                        setRole(item.value);
                        toast.info(`已切换当前身份为「${item.value}」`);
                      }}
                      className="flex cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left outline-none hover:bg-[#F1F3F4] focus:bg-[#E8F0FE]"
                    >
                      <div>
                        <div className="text-[13px] font-medium text-[#202124]">{item.value}</div>
                        <div className="text-[11px] text-[#5F6368]">{item.desc}</div>
                      </div>
                      {role === item.value && <Check className="mt-0.5 h-4 w-4 text-[#1A73E8]" />}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            <button
              type="button"
              onClick={handleReset}
              disabled={isResetting}
              title="重置全部演示数据"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-[#5F6368] hover:bg-[#F1F3F4] hover:text-[#202124] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={cn('h-3.5 w-3.5', isResetting && 'animate-spin')} />
              <span className="hidden sm:inline">重置演示</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Width Centered Pure-White Canvas */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 overflow-x-hidden">
        <div className="bg-white rounded-2xl border border-[#E8EAED] min-h-[calc(100vh-132px)] overflow-x-hidden">
          <Outlet />
        </div>
      </main>

      <CommandPalette />
    </div>
  );
}
