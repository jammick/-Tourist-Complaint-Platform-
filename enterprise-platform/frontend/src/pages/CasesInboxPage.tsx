import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, FileSearch, Inbox } from 'lucide-react';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import { useEnterpriseStore } from '../store/useEnterpriseStore';
import type { CaseStatus, InboxNavKey } from '../types/enterprise';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';

const STATUS_TABS: Array<{ key: 'all' | CaseStatus; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: '待受理', label: '待受理' },
  { key: '处理中', label: '处理中' },
  { key: '调解中', label: '调解中' },
  { key: '已移送', label: '已移送' },
  { key: '已结案', label: '已结案' },
];

const NAV_TITLES: Record<InboxNavKey, { title: string; subtitle: string }> = {
  all: {
    title: '全部涉诉工单',
    subtitle: '点击任意工单行即可进入免登录答辩与举证工作台，查看脱敏投诉详情并提交回执。',
  },
  pending: {
    title: '待我答辩',
    subtitle: '请优先处理临期及超期协查工单，按期提交书面陈述与和解方案。',
  },
  submitted: {
    title: '已提交回执',
    subtitle: '以下工单已生成正式协查回执编号，可随时点击查看已提交材料与办理进度。',
  },
};

export function CasesInboxPage() {
  const navigate = useNavigate();
  const {
    cases,
    loading,
    error,
    activeNav,
    statusFilter,
    searchQuery,
    setStatusFilter,
    setSearchQuery,
    loadCases,
  } = useEnterpriseStore();

  const navScopedCases = useMemo(() => {
    if (activeNav === 'pending') {
      return cases.filter((c) => c.responseStatus === 'pending');
    }
    if (activeNav === 'submitted') {
      return cases.filter((c) => c.responseStatus === 'submitted');
    }
    return cases;
  }, [cases, activeNav]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return navScopedCases.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.complainantName.toLowerCase().includes(q) ||
        item.jurisdictionUnit.toLowerCase().includes(q)
      );
    });
  }, [navScopedCases, statusFilter, searchQuery]);

  const overdueCount = useMemo(
    () => cases.filter((c) => c.responseStatus === 'pending' && c.deadlineTone === 'overdue').length,
    [cases],
  );
  const warningCount = useMemo(
    () => cases.filter((c) => c.responseStatus === 'pending' && c.deadlineTone === 'warning').length,
    [cases],
  );

  const headerMeta = NAV_TITLES[activeNav];

  return (
    <div className="space-y-4">
      {/* Page Title & Inline Summary */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-medium text-[#202124] leading-snug">
            {headerMeta.title}
          </h1>
          <p className="mt-1 text-[13px] text-[#5F6368]">{headerMeta.subtitle}</p>
        </div>

        <div className="flex items-center gap-3 text-[12px] text-[#5F6368] tabular-nums">
          <span>
            当前展示 <strong className="font-medium text-[#202124]">{filteredCases.length}</strong> 条
          </span>
          {overdueCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 text-[#B91C1C] font-medium">
              超期 {overdueCount}
            </span>
          )}
          {warningCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 text-[#B45309] font-medium">
              临期 {warningCount}
            </span>
          )}
        </div>
      </div>

      {/* Google-style Underline Filter Tabs */}
      <div
        role="tablist"
        aria-label="按案件状态筛选"
        className="flex items-center gap-1 border-b border-[#E8EAED] overflow-x-auto"
      >
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.key;
          const tabCount =
            tab.key === 'all'
              ? navScopedCases.length
              : navScopedCases.filter((c) => c.status === tab.key).length;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setStatusFilter(tab.key)}
              className={cn(
                'relative px-3.5 py-2.5 text-[13px] whitespace-nowrap transition-colors cursor-pointer',
                isActive
                  ? 'text-[#1A73E8] font-medium'
                  : 'text-[#5F6368] hover:text-[#202124] hover:bg-[#F8F9FA]',
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'ml-1.5 text-[12px] tabular-nums',
                  isActive ? 'text-[#1A73E8]' : 'text-[#5F6368]',
                )}
              >
                {tabCount}
              </span>
              {isActive && (
                <span
                  className="absolute left-3 right-3 bottom-0 h-[2px] rounded-t bg-[#1A73E8]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-center justify-between gap-3 text-[13px] text-[#B91C1C]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadCases()}
            className="rounded-full border border-[#FECACA] bg-white px-3 py-1 text-[12px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
          >
            重新加载
          </button>
        </div>
      )}

      {/* Main Google-style Table */}
      <div className="rounded-xl border border-[#E8EAED] bg-white overflow-hidden">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E8EAED] bg-[#F8F9FA] text-[12px] font-medium text-[#5F6368]">
              <th className="w-[152px] py-2.5 pl-4 pr-3 font-medium">工单编号</th>
              <th className="py-2.5 px-3 font-medium">涉诉事项与承办单位</th>
              <th className="w-[132px] py-2.5 px-3 font-medium">投诉人（脱敏）</th>
              <th className="w-[108px] py-2.5 px-3 font-medium text-right">诉求金额</th>
              <th className="w-[96px] py-2.5 px-3 font-medium">案件状态</th>
              <th className="w-[128px] py-2.5 px-3 font-medium">答辩时限</th>
              <th className="w-[96px] py-2.5 pl-3 pr-4 font-medium text-right">操作</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E8EAED] text-[13px]">
            {loading && cases.length === 0 ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx}>
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-4 w-full rounded bg-[#F1F3F4] animate-pulse" />
                  </td>
                </tr>
              ))
            ) : filteredCases.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F3F4] text-[#5F6368]">
                    {searchQuery ? (
                      <FileSearch className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Inbox className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-3 text-[14px] font-medium text-[#202124]">
                    暂无符合条件的涉诉工单
                  </p>
                  <p className="mt-1 text-[13px] text-[#5F6368]">
                    {searchQuery
                      ? `未找到包含“${searchQuery}”的记录，请尝试其他关键词。`
                      : '当前筛选状态下没有待展示的协查记录。'}
                  </p>
                  {(statusFilter !== 'all' || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setSearchQuery('');
                      }}
                      className="mt-4 inline-flex items-center h-[34px] rounded-full border border-[#DADCE0] bg-white px-4 text-[13px] font-medium text-[#1A73E8] hover:bg-[#F8F9FA] cursor-pointer"
                    >
                      清空筛选条件
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filteredCases.map((item) => (
                <tr
                  key={item.id}
                  tabIndex={0}
                  role="link"
                  aria-label={`查看工单 ${item.id} ${item.title}`}
                  onClick={() => navigate(`/respond/demo-${item.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/respond/demo-${item.id}`);
                    }
                  }}
                  className="group hover:bg-[#F8F9FA] focus:bg-[#E8F0FE]/50 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 pl-4 pr-3 align-middle">
                    <div className="font-medium text-[#202124] tabular-nums group-hover:text-[#1A73E8] transition-colors">
                      {item.id}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#5F6368] tabular-nums">
                      {item.submittedAt}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle min-w-0">
                    <div className="font-medium text-[#202124] truncate">{item.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#5F6368] truncate">
                      <span className="shrink-0">{item.category}</span>
                      <span className="text-[#DADCE0]" aria-hidden="true">
                        ·
                      </span>
                      <span className="truncate">{item.jurisdictionUnit}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle">
                    <div className="text-[#202124]">{item.complainantName}</div>
                    <div className="mt-0.5 text-[12px] text-[#5F6368] tabular-nums">
                      {item.complainantPhoneMasked}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle text-right font-medium text-[#202124] tabular-nums">
                    {formatCurrency(item.claimAmount)}
                  </td>

                  <td className="py-3.5 px-3 align-middle">
                    <StatusDot status={item.status} />
                  </td>

                  <td className="py-3.5 px-3 align-middle">
                    <TimeLabel text={item.deadlineText} tone={item.deadlineTone} />
                  </td>

                  <td className="py-3.5 pl-3 pr-4 align-middle text-right">
                    <span className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#1A73E8] group-hover:underline whitespace-nowrap">
                      <span>{item.responseStatus === 'pending' ? '去答辩' : '看回执'}</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
