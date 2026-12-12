import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileSearch,
  Handshake,
  Inbox,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { ENTERPRISE_PERSPECTIVE_ALL } from '../services/mockCases';
import { useEnterpriseStore } from '../store/useEnterpriseStore';
import type { CaseStatus, InboxNavKey } from '../types/enterprise';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';

const STATUS_TABS: Array<{ key: 'all' | CaseStatus; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: '待处理', label: '待处理' },
  { key: '协商中', label: '协商中' },
  { key: '已和解', label: '已和解' },
  { key: '未达成', label: '未达成' },
];

const NAV_TITLES: Record<InboxNavKey, { title: string; subtitle: string }> = {
  all: {
    title: '全部直连协商工单',
    subtitle: '点击任意反馈即可核验消费者举证、采纳 AI 协商参考并提出退赔或解释方案。',
  },
  pending: {
    title: '待我响应反馈',
    subtitle: '请优先处理临期与超期工单，24 小时内直达回应可显著提升一次和解率。',
  },
  negotiating: {
    title: '协商进行中',
    subtitle: '以下工单已发出退赔补偿方案与协议草案，可根据沟通实时调整方案金额。',
  },
  closed: {
    title: '已完结反馈档案',
    subtitle: '包含双方签字「已和解」与结束协商「未达成」历史归档记录。',
  },
  dashboard: {
    title: '运营数据看板',
    subtitle: '查看企业协商解决率与退赔趋势。',
  },
};

export function CasesInboxPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
  const {
    cases,
    selectedMerchant,
    loading,
    error,
    activeNav,
    statusFilter,
    searchQuery,
    setActiveNav,
    setStatusFilter,
    setSearchQuery,
    loadCases,
  } = useEnterpriseStore();

  const navScopedCases = useMemo(() => {
    if (activeNav === 'pending') {
      return cases.filter((c) => c.status === '待处理');
    }
    if (activeNav === 'negotiating') {
      return cases.filter((c) => c.status === '协商中');
    }
    if (activeNav === 'closed') {
      return cases.filter((c) => c.status === '已和解' || c.status === '未达成');
    }
    return cases;
  }, [cases, activeNav]);

  const tabItems = useMemo(() => {
    return STATUS_TABS.map((t) => ({
      value: t.key,
      label: t.label,
      count:
        t.key === 'all'
          ? navScopedCases.length
          : navScopedCases.filter((c) => c.status === t.key).length,
    }));
  }, [navScopedCases]);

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
        item.enterpriseName.toLowerCase().includes(q)
      );
    });
  }, [navScopedCases, statusFilter, searchQuery]);

  const pendingTotal = useMemo(
    () => cases.filter((c) => c.status === '待处理').length,
    [cases],
  );
  const negotiatingTotal = useMemo(
    () => cases.filter((c) => c.status === '协商中').length,
    [cases],
  );
  const settledTotal = useMemo(
    () => cases.filter((c) => c.status === '已和解').length,
    [cases],
  );
  const overdueCount = useMemo(
    () => cases.filter((c) => c.status === '待处理' && c.deadlineTone === 'overdue').length,
    [cases],
  );
  const warningCount = useMemo(
    () => cases.filter((c) => c.status === '待处理' && c.deadlineTone === 'warning').length,
    [cases],
  );

  const headerMeta = NAV_TITLES[activeNav] ?? NAV_TITLES.all;
  const merchantDisplay =
    selectedMerchant === ENTERPRISE_PERSPECTIVE_ALL ? '全部入驻涉旅商户（演示总览）' : selectedMerchant;

  return (
    <div className="space-y-4">
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="hero-coastal-dark rounded-xl p-5 sm:p-6"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[46%] opacity-45 hidden lg:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-[600px]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full glass-pill-dark px-3 py-1 text-[12px] text-brand-100">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
                <span>游客 — 企业直连协商通道 · {merchantDisplay}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveNav('dashboard');
                  navigate('/dashboard');
                }}
                className="inline-flex items-center gap-1 rounded-full glass-pill-dark px-3 py-1 text-[12px] text-surface hover:bg-surface/20 transition-colors"
              >
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>进入运营数据看板</span>
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            <h1 className="text-[22px] sm:text-[24px] font-semibold text-surface leading-snug">
              {headerMeta.title}
            </h1>
            <p className="text-[14px] text-brand-100/90 leading-relaxed">
              {headerMeta.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0 lg:min-w-[420px]">
            <div className="glass-card-dark rounded-lg px-4 py-3">
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <Clock className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
                <span>待响应</span>
              </div>
              <div className="mt-1 text-[26px] font-bold text-surface font-num tabular-nums leading-none">
                {pendingTotal}
              </div>
              <div className="mt-1 text-[12px] text-brand-200/80 font-num tabular-nums">
                超期 {overdueCount} · 临期 {warningCount}
              </div>
            </div>

            <div className="glass-card-dark rounded-lg px-4 py-3">
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <Handshake className="h-3.5 w-3.5 text-warning-line" aria-hidden="true" />
                <span>协商中</span>
              </div>
              <div className="mt-1 text-[26px] font-bold text-warning-line font-num tabular-nums leading-none">
                {negotiatingTotal}
              </div>
              <div className="mt-1 text-[12px] text-brand-200/80">待游客确认签字</div>
            </div>

            <div className="glass-card-dark rounded-lg px-4 py-3">
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
                <span>已和解</span>
              </div>
              <div className="mt-1 text-[26px] font-bold text-teal-line font-num tabular-nums leading-none">
                {settledTotal}
              </div>
              <div className="mt-1 text-[12px] text-brand-200/80">可导出协议 PDF</div>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="bento-shell"
      >
        <div className="bento-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line bg-subtle/45 flex flex-wrap items-center justify-between gap-3">
            <SegmentedTabs
              items={tabItems}
              value={statusFilter}
              onChange={setStatusFilter}
              variant="pill"
              size="desktop"
            />

            <div className="flex items-center gap-4">
              <div className="inline-flex items-center gap-1 font-mono-code text-[12px]" role="group" aria-label="视图切换">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={cn(
                    'px-1.5 py-0.5 transition-colors duration-150',
                    viewMode === 'list' ? 'font-bold text-ink' : 'text-ink-3 hover:text-ink',
                  )}
                >
                  {viewMode === 'list' ? '[ 列表 ]' : '列表'}
                </button>
                <span className="text-line-strong">/</span>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={cn(
                    'px-1.5 py-0.5 transition-colors duration-150',
                    viewMode === 'cards' ? 'font-bold text-ink' : 'text-ink-3 hover:text-ink',
                  )}
                >
                  {viewMode === 'cards' ? '[ 卡片 ]' : '卡片'}
                </button>
              </div>

              <div className="text-[12.5px] text-ink-2 font-mono-code tabular-nums">
                TOTAL <strong className="font-semibold text-ink">{String(filteredCases.length).padStart(2, '0')}</strong>
              </div>
            </div>
          </div>

          {error && (
            <div className="m-4 rounded-md border border-danger-line bg-danger-bg px-4 py-3 flex items-center justify-between gap-3 text-[14px] text-danger">
              <span>{error}</span>
              <Button variant="danger-outline" size="sm" onClick={() => void loadCases()}>
                重新加载
              </Button>
            </div>
          )}

          {viewMode === 'cards' && filteredCases.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {filteredCases.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(`/respond/${item.token}`)}
                  className="group bento-card bento-card-hover p-4 text-left flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-[12px] text-ink-3">
                        {String(idx + 1).padStart(2, '0')} · {item.id}
                      </span>
                      <DeadlineChip text={item.deadlineText} tone={item.deadlineTone} />
                    </div>
                    <div className="text-[15px] font-semibold text-ink line-clamp-2 group-hover:underline underline-offset-4">
                      {item.title}
                    </div>
                    <div className="text-[12.5px] text-ink-2">
                      {item.category} · {item.enterpriseName}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-line flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CaseStatusBadge status={item.status} />
                      <span className="font-num font-bold text-[15px] text-ink tabular-nums">
                        {formatCurrency(item.claimAmount)}
                      </span>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-ink-3 transition-transform duration-200 group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-subtle/75 text-[13px] font-semibold text-ink-2">
                  <th className="w-[162px] py-3 pl-4 pr-3">工单编号</th>
                  <th className="py-3 px-3">客诉事项与涉事企业</th>
                  <th className="w-[144px] py-3 px-3">消费者（脱敏）</th>
                  <th className="w-[116px] py-3 px-3 text-right">诉求金额</th>
                  <th className="w-[108px] py-3 px-3">当前状态</th>
                  <th className="w-[148px] py-3 px-3">响应/协商时限</th>
                  <th className="w-[116px] py-3 pl-3 pr-4 text-right">操作</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line text-[14px]">
                {loading && cases.length === 0 ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx}>
                      <td colSpan={7} className="px-4 py-4">
                        <div className="h-5 w-full rounded bg-subtle animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : filteredCases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-14 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full inset-well text-ink-2">
                        {searchQuery ? (
                          <FileSearch className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Inbox className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>
                      <p className="mt-3 text-[16px] font-semibold text-ink">
                        暂无符合条件的客诉工单
                      </p>
                      <p className="mt-1 text-[14px] text-ink-2">
                        {searchQuery
                          ? `未找到包含“${searchQuery}”的记录，请尝试其他关键词。`
                          : '当前视角或状态筛选下暂无工单记录。'}
                      </p>
                      {(statusFilter !== 'all' || searchQuery) && (
                        <Button
                          variant="secondary"
                          size="md"
                          onClick={() => {
                            setStatusFilter('all');
                            setSearchQuery('');
                          }}
                          className="mt-4"
                        >
                          清空筛选条件
                        </Button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredCases.map((item) => {
                    const isOverdue = item.deadlineTone === 'overdue';
                    return (
                      <tr
                        key={item.id}
                        tabIndex={0}
                        role="link"
                        aria-label={`查看工单 ${item.id} ${item.title}`}
                        onClick={() => navigate(`/respond/${item.token}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/respond/${item.token}`);
                          }
                        }}
                        className="group hover:bg-brand-50/45 focus:bg-brand-50/60 transition-colors duration-[150ms] cursor-pointer"
                      >
                        <td
                          className={cn(
                            'py-3.5 pl-4 pr-3 align-middle',
                            isOverdue && 'shadow-[inset_3.5px_0_0_var(--color-danger)]',
                          )}
                        >
                          <div className="font-mono-code font-semibold text-brand-600 tabular-nums group-hover:text-brand-700 group-hover:underline">
                            {item.id}
                          </div>
                          <div className="mt-0.5 text-[12px] text-ink-2 font-num tabular-nums">
                            {item.submittedAt}
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle min-w-0">
                          <div className="font-semibold text-ink truncate group-hover:text-brand-900">
                            {item.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-2 truncate">
                            <span className="inline-flex rounded-xs bg-subtle px-1.5 py-0.2 font-medium text-ink-2 shrink-0">
                              {item.category}
                            </span>
                            <span className="truncate">{item.enterpriseName} · {item.district}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <div className="text-[14px] font-medium text-ink">{item.complainantName}</div>
                          <div className="mt-0.5 text-[12px] text-ink-2 font-mono-code tabular-nums">
                            {item.complainantPhoneMasked}
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-middle text-right font-bold text-ink font-num tabular-nums">
                          {formatCurrency(item.claimAmount)}
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <CaseStatusBadge status={item.status} />
                        </td>

                        <td className="py-3.5 px-3 align-middle">
                          <DeadlineChip text={item.deadlineText} tone={item.deadlineTone} />
                        </td>

                        <td className="py-3.5 pl-3 pr-4 align-middle text-right">
                          <Button
                            variant={item.status === '待处理' ? 'primary' : 'secondary'}
                            size="sm"
                            tabIndex={-1}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/respond/${item.token}`);
                            }}
                            rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                          >
                            {item.status === '待处理'
                              ? '去协商'
                              : item.status === '协商中'
                                ? '跟进方案'
                                : '看归档'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>
    </div>
  );
}
