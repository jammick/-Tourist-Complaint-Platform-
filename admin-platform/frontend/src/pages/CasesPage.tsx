import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  AlarmClock,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  FolderKanban,
  Inbox,
  SlidersHorizontal,
  Siren,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { CaseCategory, CaseStatus, District } from '../types/case';
import { cn } from '../utils/cn';
import { EmptyState } from '../components/EmptyState';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';

type TabKey = '全部' | CaseStatus;

const TABS: TabKey[] = ['全部', '待受理', '处理中', '调解中', '已移送', '已结案'];
const ALL_DISTRICTS: District[] = ['海州区', '云山区', '滨湖区'];
const ALL_CATEGORIES: CaseCategory[] = [
  '酒店住宿',
  'OTA退改',
  '跟团强制购物',
  '景区票务',
  '餐饮消费',
  '导游服务',
];

function parseTab(raw: string | null): TabKey {
  if (raw && (TABS as string[]).includes(raw)) {
    return raw as TabKey;
  }
  return '全部';
}

export function CasesPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const cases = useAppStore((s) => s.cases);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const setSearchQuery = useAppStore((s) => s.setSearchQuery);

  const activeTab = parseTab(searchParams.get('tab'));
  const [onlyNearDue, setOnlyNearDue] = useState(false);
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [selectedDistricts, setSelectedDistricts] = useState<District[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<CaseCategory[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');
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
    }, 180);
  };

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

  const tabItems = useMemo(() => {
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
    return TABS.map((t) => ({ value: t, label: t, count: map[t] }));
  }, [cases]);

  const advancedFilterCount = selectedDistricts.length + selectedCategories.length;

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases
      .filter((c) => {
        if (activeTab !== '全部' && c.status !== activeTab) return false;
        if (onlyNearDue && !onlyOverdue && c.urgency !== 'near_due') return false;
        if (onlyOverdue && !onlyNearDue && c.urgency !== 'overdue') return false;
        if (onlyNearDue && onlyOverdue && c.urgency !== 'near_due' && c.urgency !== 'overdue') {
          return false;
        }
        if (selectedDistricts.length > 0 && !selectedDistricts.includes(c.district)) {
          return false;
        }
        if (selectedCategories.length > 0 && !selectedCategories.includes(c.category)) {
          return false;
        }
        if (!q) return true;
        return (
          c.caseNo.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.respondentName.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.complainantName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rank = (u: string, status: string) => {
          if (status === '已结案' || status === '已移送') return 100000;
          if (u === 'overdue') return -10000 + a.remainingHours;
          return 0;
        };
        const ra = rank(a.urgency, a.status);
        const rb = rank(b.urgency, b.status);
        if (ra !== rb) return ra - rb;
        return a.remainingHours - b.remainingHours;
      });
  }, [
    cases,
    activeTab,
    onlyNearDue,
    onlyOverdue,
    selectedDistricts,
    selectedCategories,
    searchQuery,
  ]);

  const toggleDistrict = (d: District) => {
    setSelectedDistricts((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
    );
  };

  const toggleCategory = (cat: CaseCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat],
    );
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setOnlyNearDue(false);
    setOnlyOverdue(false);
    setSelectedDistricts([]);
    setSelectedCategories([]);
    handleTabChange('全部');
  };

  return (
    <div className="space-y-4">
      {/* Deep Coastal Cases Command Hero + 4 Frosted Glass Quick-Filter Tiles */}
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="hero-coastal-dark rounded-xl p-5 sm:px-6"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[44%] opacity-40 hidden lg:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
          <div className="space-y-1.5 max-w-[540px]">
            <div className="inline-flex items-center gap-2 rounded-full glass-pill-dark px-3 py-0.5 text-[12px] text-brand-100">
              <FolderKanban className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
              <span>海州市三区协同受理总台 · 首接负责制</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[22px] sm:text-[24px] font-semibold text-surface">案件协同中心</h1>
              {searchQuery.trim() && (
                <span className="inline-flex items-center gap-1.5 rounded-full glass-pill-dark px-3 py-0.5 text-[12px] text-surface">
                  <span>检索：“{searchQuery.trim()}”</span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="清除搜索条件"
                    className="rounded-full p-0.5 hover:bg-surface/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
            <p className="text-[13.5px] text-brand-100/90">
              默认按法定办理时限紧迫度自动排序，共建档{' '}
              <strong className="font-num tabular-nums text-surface font-semibold">{cases.length}</strong>{' '}
              件跨区旅游投诉案件。
            </p>
          </div>

          {/* 4 Interactive Frosted Glass KPI Filter Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 xl:min-w-[580px]">
            <button
              type="button"
              onClick={() => handleTabChange('待受理')}
              className="glass-card-dark rounded-lg px-4 py-3 text-left transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <Inbox className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
                <span>待受理 (2日内)</span>
              </div>
              <div className="mt-1.5 text-[26px] font-bold text-surface font-num tabular-nums leading-none">
                {kpis.pending}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('处理中')}
              className="glass-card-dark rounded-lg px-4 py-3 text-left transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <FolderKanban className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
                <span>核查与调解中</span>
              </div>
              <div className="mt-1.5 text-[26px] font-bold text-brand-100 font-num tabular-nums leading-none">
                {kpis.inProgress}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setOnlyOverdue(true);
                setOnlyNearDue(true);
              }}
              className="glass-card-dark rounded-lg px-4 py-3 text-left transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <AlertTriangle className="h-3.5 w-3.5 text-warning-line" aria-hidden="true" />
                <span>临期 / 超期</span>
              </div>
              <div className="mt-1.5 text-[26px] font-bold text-warning-line font-num tabular-nums leading-none">
                {kpis.warning}
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('已结案')}
              className="glass-card-dark rounded-lg px-4 py-3 text-left transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-1.5 text-[12px] text-brand-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
                <span>按期办结率</span>
              </div>
              <div className="mt-1.5 text-[26px] font-bold text-teal-line font-num tabular-nums leading-none">
                {kpis.onTimeRate}%
              </div>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Double-Bezel Bento Table Container */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="bento-shell"
      >
        <div className="bento-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle/35 px-4 py-2.5">
            <SegmentedTabs
              items={tabItems}
              value={activeTab}
              onChange={handleTabChange}
              variant="pill"
              size="desktop"
            />

            <div className="flex items-center gap-2">
              {/* 197 Historias Ilustradas Bracketed View Switcher */}
              <div className="hidden sm:inline-flex items-center gap-1 mr-1 font-mono-code text-[12px]" role="group" aria-label="视图切换">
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

              <button
                type="button"
                aria-pressed={onlyNearDue}
                onClick={() => setOnlyNearDue((v) => !v)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[13px] font-medium transition-colors duration-[140ms]',
                  onlyNearDue
                    ? 'border-warning-line bg-warning-bg text-warning shadow-2xs'
                    : 'btn-porcelain-secondary text-ink-2',
                )}
              >
                <AlarmClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>临期</span>
              </button>

              <button
                type="button"
                aria-pressed={onlyOverdue}
                onClick={() => setOnlyOverdue((v) => !v)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[13px] font-medium transition-colors duration-[140ms]',
                  onlyOverdue
                    ? 'border-danger-line bg-danger-bg text-danger shadow-2xs'
                    : 'btn-porcelain-secondary text-ink-2',
                )}
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>超期</span>
              </button>

              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[13px] font-medium transition-colors duration-[140ms]',
                      advancedFilterCount > 0
                        ? 'border-brand-200 bg-brand-50 text-brand-600 shadow-2xs'
                        : 'btn-porcelain-secondary text-ink-2',
                    )}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>高级筛选</span>
                    {advancedFilterCount > 0 && (
                      <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[12px] font-num text-surface">
                        {advancedFilterCount}
                      </span>
                    )}
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={6}
                    className="z-50 w-60 bento-shell"
                  >
                    <div className="bento-card p-1.5">
                      <div className="px-2.5 py-1 text-[12px] font-semibold text-ink-2">
                        管辖区县
                      </div>
                      {ALL_DISTRICTS.map((d) => (
                        <DropdownMenu.CheckboxItem
                          key={d}
                          checked={selectedDistricts.includes(d)}
                          onCheckedChange={() => toggleDistrict(d)}
                          onSelect={(e) => e.preventDefault()}
                          className="flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-1.5 text-[13px] text-ink outline-none hover:bg-subtle"
                        >
                          <span>{d}</span>
                          <span
                            className={cn(
                              'h-4 w-4 rounded-xs border flex items-center justify-center text-[12px] leading-none',
                              selectedDistricts.includes(d)
                                ? 'border-brand-600 bg-brand-600 text-surface'
                                : 'border-line-strong bg-surface',
                            )}
                          >
                            {selectedDistricts.includes(d) ? '✓' : ''}
                          </span>
                        </DropdownMenu.CheckboxItem>
                      ))}

                      <DropdownMenu.Separator className="my-1.5 h-px bg-line" />
                      <div className="px-2.5 py-1 text-[12px] font-semibold text-ink-2">
                        问题类型
                      </div>
                      {ALL_CATEGORIES.map((cat) => (
                        <DropdownMenu.CheckboxItem
                          key={cat}
                          checked={selectedCategories.includes(cat)}
                          onCheckedChange={() => toggleCategory(cat)}
                          onSelect={(e) => e.preventDefault()}
                          className="flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-1.5 text-[13px] text-ink outline-none hover:bg-subtle"
                        >
                          <span>{cat}</span>
                          <span
                            className={cn(
                              'h-4 w-4 rounded-xs border flex items-center justify-center text-[12px] leading-none',
                              selectedCategories.includes(cat)
                                ? 'border-brand-600 bg-brand-600 text-surface'
                                : 'border-line-strong bg-surface',
                            )}
                          >
                            {selectedCategories.includes(cat) ? '✓' : ''}
                          </span>
                        </DropdownMenu.CheckboxItem>
                      ))}

                      {advancedFilterCount > 0 && (
                        <>
                          <DropdownMenu.Separator className="my-1.5 h-px bg-line" />
                          <DropdownMenu.Item
                            onSelect={() => {
                              setSelectedDistricts([]);
                              setSelectedCategories([]);
                            }}
                            className="cursor-pointer rounded-sm px-2.5 py-1.5 text-center text-[13px] font-medium text-brand-600 outline-none hover:bg-brand-50"
                          >
                            清空高级筛选
                          </DropdownMenu.Item>
                        </>
                      )}
                    </div>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </div>

          {/* Column Header (fits 1280px cleanly with zero horizontal scroll) */}
          <div className="hidden md:grid grid-cols-[166px_minmax(0,1fr)_86px_108px_144px_24px] items-center gap-3 border-b border-line bg-subtle/75 px-4 py-3 text-[13px] font-semibold text-ink-2">
            <div>案件编号</div>
            <div>投诉概要与被投诉经营主体</div>
            <div>管辖区域</div>
            <div>办理状态</div>
            <div className="text-right">法定时限</div>
            <div />
          </div>

          {isSwitching ? (
            <div className="divide-y divide-line" aria-busy="true" aria-label="正在切换列表">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[166px_minmax(0,1fr)_86px_108px_144px_24px] items-center gap-3 px-4 py-3.5"
                >
                  <div className="h-4 w-28 rounded skeleton-shimmer" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                    <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-4 w-12 rounded skeleton-shimmer" />
                  <div className="h-5 w-16 rounded skeleton-shimmer" />
                  <div className="ml-auto h-5 w-20 rounded skeleton-shimmer" />
                  <div />
                </div>
              ))}
            </div>
          ) : filteredCases.length === 0 ? (
            <EmptyState
              title="暂无符合当前筛选条件的投诉案件"
              description="可调整上方状态标签、时限提醒或清空高级筛选后查看全部案件。"
              actionLabel="重置筛选条件"
              onAction={resetAllFilters}
            />
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {filteredCases.map((item, idx) => {
                const isOverdue = item.urgency === 'overdue';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/cases/${item.id}`)}
                    className={cn(
                      'group bento-card bento-card-hover p-4 text-left flex flex-col justify-between gap-3',
                      isOverdue && 'border-l-[3px] border-l-danger',
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-code text-[12px] text-ink-3">
                          {String(idx + 1).padStart(2, '0')} · {item.caseNo}
                        </span>
                        <DeadlineChip
                          text={item.timeText}
                          urgency={item.urgency}
                          paused={item.clockPaused}
                        />
                      </div>
                      <div className="text-[15px] font-semibold text-ink line-clamp-2 group-hover:underline underline-offset-4">
                        {item.title}
                      </div>
                      <div className="text-[12.5px] text-ink-2 truncate">
                        {item.respondentName} · {item.district}
                      </div>
                    </div>
                    <div className="pt-3 border-t border-line flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CaseStatusBadge status={item.status} />
                        <span className="font-num font-bold text-[14px] text-ink tabular-nums">
                          ¥ {item.claimAmount.toLocaleString('zh-CN')}
                        </span>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-ink-3 transition-transform duration-200 group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-line">
              {filteredCases.map((item) => {
                const isOverdue = item.urgency === 'overdue';
                const isUrgent =
                  item.status !== '已结案' &&
                  item.status !== '已移送' &&
                  (isOverdue || item.category === '跟团强制购物');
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
                      'group grid grid-cols-1 md:grid-cols-[166px_minmax(0,1fr)_86px_108px_144px_24px] items-center gap-2 md:gap-3 min-h-[56px] px-4 py-3.5 hover:bg-brand-50/45 transition-colors duration-[150ms] cursor-pointer',
                      isOverdue && 'border-l-[3.5px] border-l-danger pl-[12.5px]',
                    )}
                  >
                    <div className="flex items-center justify-between md:justify-start gap-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isUrgent && (
                          <Siren className="h-4 w-4 shrink-0 text-danger" aria-label="紧急督办" />
                        )}
                        <span className="font-mono-code tabular-nums text-[14px] font-semibold text-brand-600 group-hover:text-brand-700 group-hover:underline truncate">
                          {item.caseNo}
                        </span>
                      </div>
                      <div className="md:hidden">
                        <DeadlineChip
                          text={item.timeText}
                          urgency={item.urgency}
                          paused={item.clockPaused}
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold text-ink group-hover:text-brand-900">
                        {item.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-2">
                        <span className="truncate max-w-[260px]">{item.respondentName}</span>
                        <span className="inline-flex rounded-xs bg-subtle px-1.5 py-0.2 font-medium text-ink-2">
                          {item.category}
                        </span>
                        <span className="font-num tabular-nums font-medium text-ink">
                          诉求 ¥ {item.claimAmount.toLocaleString('zh-CN')}
                        </span>
                      </div>
                    </div>

                    <div className="text-[13.5px] font-medium text-ink-2 whitespace-nowrap">
                      {item.district}
                    </div>

                    <div>
                      <CaseStatusBadge status={item.status} />
                    </div>

                    <div className="hidden md:flex justify-end">
                      <DeadlineChip
                        text={item.timeText}
                        urgency={item.urgency}
                        paused={item.clockPaused}
                      />
                    </div>

                    <div className="hidden md:flex justify-end text-ink-2 opacity-65 group-hover:opacity-100">
                      <ChevronRight className="h-4 w-4 transition-transform duration-[150ms] group-hover:translate-x-0.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
