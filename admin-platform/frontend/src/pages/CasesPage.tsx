import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { CaseStatus } from '../types/case';
import { cn } from '../utils/cn';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import { EmptyState } from '../components/EmptyState';

type TabKey = '全部' | CaseStatus;

const TABS: TabKey[] = ['全部', '待受理', '处理中', '调解中', '已移送', '已结案'];

function parseTab(raw: string | null): TabKey {
  if (raw && (TABS as string[]).includes(raw)) {
    return raw as TabKey;
  }
  return '全部';
}

export function CasesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const cases = useAppStore((s) => s.cases);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);

  const activeTab = parseTab(searchParams.get('tab'));
  const [isSwitching, setIsSwitching] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleTabChange = (tab: TabKey) => {
    if (tab === activeTab) return;
    if (tab === '全部') {
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
    setIsSwitching(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setIsSwitching(false);
    }, 260);
  };

  // KPI metrics computed live from store
  const kpis = useMemo(() => {
    const pending = cases.filter((c) => c.status === '待受理').length;
    const inProgress = cases.filter((c) => c.status === '处理中' || c.status === '调解中').length;
    const warning = cases.filter((c) => c.urgency === 'overdue' || c.urgency === 'near_due').length;
    const closedCount = cases.filter((c) => c.status === '已结案').length;
    const resolvedTotal = cases.filter((c) => c.status === '已结案' || c.status === '已移送').length;
    const onTimeRate =
      resolvedTotal > 0 ? Math.round((closedCount / resolvedTotal) * 100) : 100;
    return { pending, inProgress, warning, onTimeRate };
  }, [cases]);

  const countsByTab = useMemo(() => {
    const map: Record<TabKey, number> = {
      全部: cases.length,
      待受理: 0,
      处理中: 0,
      调解中: 0,
      已移送: 0,
      已结案: 0,
    };
    for (const c of cases) {
      map[c.status] += 1;
    }
    return map;
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (activeTab !== '全部' && c.status !== activeTab) return false;
      if (!q) return true;
      return (
        c.caseNo.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.respondentName.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.complainantName.toLowerCase().includes(q)
      );
    });
  }, [cases, activeTab, searchQuery]);

  return (
    <div className="px-6 py-6 max-w-[1360px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <div>
          <h1 className="text-[20px] font-medium text-[#202124]">案件中心</h1>
          <p className="mt-0.5 text-[13px] text-[#5F6368]">
            海州市旅游投诉统一受理与协同处理工作台 · 共{' '}
            <span className="tabular-nums font-medium text-[#202124]">{cases.length}</span> 件模拟案件
          </p>
        </div>
        {searchQuery.trim() && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-[#F8F9FA] px-3 py-1 text-[12px] text-[#202124]">
            <span>搜索：“{searchQuery.trim()}”</span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="清除搜索条件"
              className="rounded-full p-0.5 text-[#5F6368] hover:bg-[#E8EAED]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 4 clean flat KPI summary cells in a single 1px #DADCE0 divided strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-xl border border-[#DADCE0] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DADCE0] overflow-hidden mb-6">
        <button
          type="button"
          onClick={() => handleTabChange('待受理')}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] transition-colors"
        >
          <div className="text-[12px] text-[#5F6368]">待受理（2 工作日内）</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#202124] tabular-nums leading-tight">
            {kpis.pending}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('处理中')}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] transition-colors"
        >
          <div className="text-[12px] text-[#5F6368]">办理与调解中</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#1A73E8] tabular-nums leading-tight">
            {kpis.inProgress}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('全部')}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] transition-colors"
        >
          <div className="text-[12px] text-[#5F6368]">临期 / 超期预警</div>
          <div
            className={cn(
              'mt-1.5 text-[24px] font-medium tabular-nums leading-tight',
              kpis.warning > 0 ? 'text-[#C5221F]' : 'text-[#202124]'
            )}
          >
            {kpis.warning}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('已结案')}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] transition-colors"
        >
          <div className="text-[12px] text-[#5F6368]">已办结按期率</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#137333] tabular-nums leading-tight">
            {kpis.onTimeRate}%
          </div>
        </button>
      </div>

      {/* Google Underline Tabs */}
      <div
        role="tablist"
        aria-label="案件状态筛选"
        className="flex items-center gap-1 border-b border-[#E8EAED] overflow-x-auto"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab)}
              className={cn(
                'relative px-4 py-2.5 text-[14px] whitespace-nowrap transition-colors',
                isActive
                  ? 'font-medium text-[#1A73E8]'
                  : 'text-[#5F6368] hover:text-[#202124] hover:bg-[#F8F9FA]'
              )}
            >
              <span>{tab}</span>
              <span
                className={cn(
                  'ml-1.5 tabular-nums text-[12px]',
                  isActive ? 'text-[#1A73E8]' : 'text-[#5F6368]'
                )}
              >
                {countsByTab[tab]}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#1A73E8]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* List Table Container */}
      <div className="mt-2">
        {/* Column Header */}
        <div className="hidden md:grid grid-cols-[152px_minmax(0,1fr)_96px_104px_124px_24px] items-center gap-3 border-b border-[#E8EAED] px-4 py-2.5 text-[12px] font-medium text-[#5F6368]">
          <div>案件编号</div>
          <div>投诉概要与被投诉方</div>
          <div>管辖区域</div>
          <div>状态</div>
          <div className="text-right">时限</div>
          <div />
        </div>

        {/* 260ms shimmer skeleton on tab switch */}
        {isSwitching ? (
          <div className="divide-y divide-[#E8EAED]" aria-busy="true" aria-label="正在切换列表">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="grid grid-cols-[152px_minmax(0,1fr)_96px_104px_124px_24px] items-center gap-3 px-4 py-3.5"
              >
                <div className="h-4 w-28 rounded skeleton-shimmer" />
                <div className="space-y-1.5">
                  <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                </div>
                <div className="h-4 w-12 rounded skeleton-shimmer" />
                <div className="h-4 w-16 rounded skeleton-shimmer" />
                <div className="ml-auto h-4 w-20 rounded skeleton-shimmer" />
                <div />
              </div>
            ))}
          </div>
        ) : filteredCases.length === 0 ? (
          <EmptyState
            actionLabel="重置筛选条件"
            onAction={() => {
              setSearchQuery('');
              handleTabChange('全部');
            }}
          />
        ) : (
          <div className="divide-y divide-[#E8EAED]">
            {filteredCases.map((item) => {
              const isOverdue = item.urgency === 'overdue';
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/cases/${item.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/cases/${item.id}`);
                    }
                  }}
                  className={cn(
                    'group grid grid-cols-1 md:grid-cols-[152px_minmax(0,1fr)_96px_104px_124px_24px] items-center gap-2 md:gap-3 px-4 py-3.5 hover:bg-[#F1F3F4] transition-colors cursor-pointer',
                    isOverdue && 'border-l-[3px] border-l-[#C5221F] pl-[13px]'
                  )}
                >
                  {/* Case No */}
                  <div className="flex items-center justify-between md:block">
                    <span className="tabular-nums text-[13px] font-medium text-[#1A73E8] group-hover:underline">
                      {item.caseNo}
                    </span>
                    <div className="md:hidden">
                      <TimeLabel
                        text={item.timeText}
                        urgency={item.urgency}
                        paused={item.clockPaused}
                      />
                    </div>
                  </div>

                  {/* Summary + Respondent */}
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-medium text-[#202124]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#5F6368]">
                      <span className="truncate max-w-[280px]">{item.respondentName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">诉求 ¥{item.claimAmount.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* District */}
                  <div className="text-[13px] text-[#5F6368]">{item.district}</div>

                  {/* StatusDot */}
                  <div>
                    <StatusDot status={item.status} />
                  </div>

                  {/* TimeLabel */}
                  <div className="hidden md:flex justify-end">
                    <TimeLabel
                      text={item.timeText}
                      urgency={item.urgency}
                      paused={item.clockPaused}
                    />
                  </div>

                  {/* Chevron */}
                  <div className="hidden md:flex justify-end text-[#5F6368] opacity-60 group-hover:opacity-100">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
