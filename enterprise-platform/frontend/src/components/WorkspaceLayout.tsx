import { type ReactNode, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  Inbox,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ENTERPRISE_IDENTITY } from '../services/mockCases';
import { useEnterpriseStore } from '../store/useEnterpriseStore';
import type { InboxNavKey } from '../types/enterprise';
import { cn } from '../utils/cn';

interface WorkspaceLayoutProps {
  children: ReactNode;
}

export function WorkspaceLayout({ children }: WorkspaceLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    cases,
    activeNav,
    searchQuery,
    setActiveNav,
    setSearchQuery,
    resetDemo,
  } = useEnterpriseStore();
  const [resetting, setResetting] = useState(false);

  const totalCount = cases.length;
  const pendingCount = cases.filter((c) => c.responseStatus === 'pending').length;
  const submittedCount = cases.filter((c) => c.responseStatus === 'submitted').length;

  const isDetailRoute = location.pathname.startsWith('/respond/');

  const navItems: Array<{
    key: InboxNavKey;
    label: string;
    count: number;
    icon: typeof Inbox;
  }> = [
    { key: 'all', label: '全部工单', count: totalCount, icon: Inbox },
    { key: 'pending', label: '待我答辩', count: pendingCount, icon: Clock },
    { key: 'submitted', label: '已提交回执', count: submittedCount, icon: CheckCircle2 },
  ];

  const handleNavSelect = (key: InboxNavKey) => {
    setActiveNav(key);
    if (isDetailRoute) {
      navigate('/');
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (isDetailRoute && value.trim().length > 0) {
      navigate('/');
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemo();
      toast.success('已重置企业协查演示数据');
      if (isDetailRoute) {
        navigate('/');
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#202124]">
      {/* 28px Understated Demo Bar */}
      <div
        role="banner"
        className="h-[28px] shrink-0 bg-[#F1F3F4] border-b border-[#E8EAED] px-4 sm:px-6 flex items-center justify-between text-[12px] text-[#5F6368]"
      >
        <span className="truncate">演示环境 · 数据为模拟 · 企业协查端</span>
        <span className="hidden sm:inline tabular-nums text-[#5F6368]">
          信用代码：{ENTERPRISE_IDENTITY.creditCodeMasked} · 免登录协查模式
        </span>
      </div>

      {/* 64px Google Classic Top Horizontal Navigation Bar (No Left Sidebar) */}
      <header className="sticky top-0 z-30 h-[64px] shrink-0 bg-white border-b border-[#E8EAED] px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto h-full flex items-center justify-between gap-4">
          {/* Left: Brand Lockup + Inline Horizontal Top Navigation */}
          <div className="flex items-center gap-5 h-full shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveNav('all');
                navigate('/');
              }}
              className="flex items-center gap-2.5 text-left rounded-lg py-1 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1A73E8] text-white">
                <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-[16px] font-medium text-[#202124] whitespace-nowrap">
                海州文旅 · 企业应答
              </span>
            </button>

            <nav aria-label="工单视图导航" className="hidden sm:flex items-center gap-1 h-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = !isDetailRoute && activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavSelect(item.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'relative h-full px-3 inline-flex items-center gap-1.5 text-[14px] whitespace-nowrap transition-colors cursor-pointer',
                      isActive
                        ? 'text-[#1A73E8] font-medium'
                        : 'text-[#5F6368] hover:text-[#202124]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    <span
                      className={cn(
                        'text-[12px] tabular-nums ml-0.5',
                        isActive ? 'text-[#1A73E8]' : 'text-[#5F6368]'
                      )}
                    >
                      {item.count}
                    </span>
                    {isActive && (
                      <span className="absolute bottom-0 left-2.5 right-2.5 h-[3px] rounded-t-full bg-[#1A73E8]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Center: Compact Google Pill Search Bar */}
          <div className="hidden md:flex flex-1 max-w-[400px] min-w-[180px]">
            <div className="flex items-center h-[40px] w-full rounded-full bg-[#F1F3F4] px-3.5 transition-all duration-150 focus-within:bg-white focus-within:shadow-[0_1px_6px_rgba(32,33,36,0.22)]">
              <Search className="h-4 w-4 text-[#5F6368] shrink-0 mr-2" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="搜索工单编号、事项或承办单位..."
                aria-label="搜索涉诉工单"
                className="w-full bg-transparent text-[14px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清空搜索"
                  className="ml-1.5 p-1 rounded-full text-[#5F6368] hover:bg-[#E8EAED] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Enterprise Identity Badge & Reset */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3 py-1.5 text-[12px] text-[#202124]">
              <Building2 className="h-3.5 w-3.5 text-[#1A73E8] shrink-0" aria-hidden="true" />
              <span className="font-medium truncate max-w-[160px]">{ENTERPRISE_IDENTITY.name}</span>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              title="重置全部模拟答辩与工单状态"
              className="inline-flex items-center gap-1.5 h-[36px] rounded-full border border-[#DADCE0] bg-white px-3 text-[13px] font-medium text-[#3C4043] hover:bg-[#F1F3F4] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw
                className={cn('h-3.5 w-3.5 text-[#5F6368]', resetting && 'animate-spin')}
                aria-hidden="true"
              />
              <span>重置演示</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Width Centered Pure-White Canvas (Zero Left Sidebar) */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 overflow-x-hidden">
        <div className="bg-white rounded-2xl border border-[#E8EAED] min-h-[calc(100vh-132px)] px-5 sm:px-6 py-5">
          {children}
        </div>
      </main>
    </div>
  );
}
