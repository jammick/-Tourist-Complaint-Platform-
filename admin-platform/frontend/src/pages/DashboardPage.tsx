import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import * as echarts from 'echarts';
import { Activity, ChevronRight, Download, Moon, Siren, Sun, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import type { District } from '../types/case';
import { cn } from '../utils/cn';
import { HaizhouDistrictMap } from '../components/HaizhouDistrictMap';
import { EmptyState } from '../components/EmptyState';
import { BarList } from '../components/ui/BarList';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { CategoryBar, type CategorySegment } from '../components/ui/CategoryBar';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { NumberTicker } from '../components/ui/NumberTicker';
import { Tracker, type TrackerBlock } from '../components/ui/Tracker';
import { createBaseChartOptions } from '../styles/echartsTheme';
import { tokens } from '../styles/tokens';

function buildSlaTracker(overdueCount: number, nearDueCount: number): TrackerBlock[] {
  return Array.from({ length: 30 }, (_, idx) => {
    const day = idx + 1;
    const label = `11/${String(day).padStart(2, '0')}`;
    if (day === 29 && overdueCount > 0) {
      return { key: `d-${day}`, tone: 'danger', tooltip: `${label} · 存在超期督办 ${overdueCount} 件` };
    }
    if ((day === 24 || day === 28) && nearDueCount > 0) {
      return { key: `d-${day}`, tone: 'warning', tooltip: `${label} · 临期预警 ${nearDueCount} 件` };
    }
    if (day === 12 || day === 19) {
      return { key: `d-${day}`, tone: 'warning', tooltip: `${label} · 临期提醒 1 件（已按期处理）` };
    }
    return { key: `d-${day}`, tone: 'success', tooltip: `${label} · 按期办结达标 100%` };
  });
}

function MiniSparkline({
  points,
  strokeColor,
  fillId,
}: {
  points: number[];
  strokeColor: string;
  fillId: string;
}) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(max - min, 1);
  const width = 120;
  const height = 34;

  const coords = points.map((v, i) => {
    const x = (i / Math.max(points.length - 1, 1)) * width;
    const y = height - 4 - ((v - min) / span) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-8 w-24 shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RadialProgressGauge({ percent }: { percent: number }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;

  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11 shrink-0 -rotate-90" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke="hsla(142, 60%, 45%, 0.16)"
        strokeWidth="4.5"
      />
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke="hsl(142, 72%, 35%)"
        strokeWidth="4.5"
        strokeDasharray={c}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const cases = useAppStore((s) => s.cases);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [cockpitDark, setCockpitDark] = useState(false);
  const trendChartRef = useRef<HTMLDivElement>(null);

  const scopedCases = useMemo(
    () => (selectedDistrict ? cases.filter((c) => c.district === selectedDistrict) : cases),
    [cases, selectedDistrict],
  );

  const kpis = useMemo(() => {
    const total = scopedCases.length;
    const active = scopedCases.filter(
      (c) => c.status !== '已结案' && c.status !== '已移送',
    ).length;
    const nearDue = scopedCases.filter((c) => c.urgency === 'near_due').length;
    const overdue = scopedCases.filter((c) => c.urgency === 'overdue').length;
    const closed = scopedCases.filter((c) => c.status === '已结案').length;
    const resolved = scopedCases.filter(
      (c) => c.status === '已结案' || c.status === '已移送',
    ).length;
    const onTimeRate = resolved > 0 ? Math.round((closed / resolved) * 100) : 100;
    return { total, active, nearDue, overdue, onTimeRate };
  }, [scopedCases]);

  const categoryBars = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of scopedCases) {
      counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value, hint: '件' }));
  }, [scopedCases]);

  const statusSegments: CategorySegment[] = useMemo(() => {
    const pendingOrActive = scopedCases.filter(
      (c) => (c.status === '待受理' || c.status === '处理中') && c.urgency !== 'overdue',
    ).length;
    const mediating = scopedCases.filter(
      (c) => c.status === '调解中' && c.urgency !== 'overdue',
    ).length;
    const closed = scopedCases.filter((c) => c.status === '已结案').length;
    const transferred = scopedCases.filter((c) => c.status === '已移送').length;
    const overdue = scopedCases.filter((c) => c.urgency === 'overdue').length;

    return [
      { label: '受理与办理', value: pendingOrActive, colorClass: 'bg-brand-600', dotClass: 'bg-brand-600' },
      { label: '调解中', value: mediating, colorClass: 'bg-teal', dotClass: 'bg-teal' },
      { label: '已结案', value: closed, colorClass: 'bg-success', dotClass: 'bg-success' },
      { label: '已移送', value: transferred, colorClass: 'bg-violet', dotClass: 'bg-violet' },
      { label: '超期预警', value: overdue, colorClass: 'bg-danger', dotClass: 'bg-danger' },
    ];
  }, [scopedCases]);

  const trackerData = useMemo(
    () => buildSlaTracker(kpis.overdue, kpis.nearDue),
    [kpis.overdue, kpis.nearDue],
  );

  const priorityCases = useMemo(() => {
    return scopedCases
      .filter((c) => c.urgency === 'overdue' || c.urgency === 'near_due' || c.status === '待受理')
      .sort((a, b) => a.remainingHours - b.remainingHours);
  }, [scopedCases]);

  useEffect(() => {
    const el = trendChartRef.current;
    if (!el) return;
    const chart = echarts.init(el);
    const theme = createBaseChartOptions();

    const factor =
      selectedDistrict === '海州区'
        ? 0.45
        : selectedDistrict === '云山区'
          ? 0.28
          : selectedDistrict === '滨湖区'
            ? 0.27
            : 1;
    const months = ['7月', '8月', '9月', '10月', '11月', '12月'];
    const accepted = [26, 34, 29, 41, 22, 12].map((n) => Math.max(1, Math.round(n * factor)));
    const closed = [24, 31, 28, 38, 20, 9].map((n) => Math.max(1, Math.round(n * factor)));
    const transferred = [2, 3, 1, 3, 2, 1].map((n) => Math.max(0, Math.round(n * factor)));

    const axisLabelColor = cockpitDark ? 'hsla(0, 0%, 100%, 0.65)' : theme.axisLabelStyle.color;
    const splitLineColor = cockpitDark ? 'hsla(0, 0%, 100%, 0.10)' : theme.splitLineStyle.lineStyle.color;
    const primaryLineColor = cockpitDark ? 'hsl(0, 0%, 96%)' : 'hsl(240, 6%, 6%)';
    const secondaryLineColor = cockpitDark ? 'hsl(240, 5%, 64%)' : 'hsl(240, 5%, 45%)';

    chart.setOption({
      animationDuration: 360,
      color: theme.color,
      textStyle: theme.textStyle,
      grid: { top: 36, right: 16, bottom: 24, left: 36 },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: {
          ...theme.legendTextStyle,
          color: axisLabelColor,
        },
      },
      tooltip: theme.tooltip,
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: { ...theme.axisLabelStyle, color: axisLabelColor },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
        axisLabel: { ...theme.axisLabelStyle, color: axisLabelColor },
      },
      series: [
        {
          name: '受理量',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          data: accepted,
          itemStyle: { color: primaryLineColor },
          lineStyle: { width: 2.5, color: primaryLineColor },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: cockpitDark ? 'hsla(0, 0%, 100%, 0.16)' : 'hsla(240, 6%, 6%, 0.12)' },
              { offset: 1, color: 'hsla(0, 0%, 0%, 0)' },
            ]),
          },
        },
        {
          name: '按期办结',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          data: closed,
          itemStyle: { color: secondaryLineColor },
          lineStyle: { width: 2, type: 'dashed', color: secondaryLineColor },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'hsla(240, 5%, 50%, 0.08)' },
              { offset: 1, color: 'hsla(0, 0%, 0%, 0)' },
            ]),
          },
        },
        {
          name: '移送执法',
          type: 'bar',
          barWidth: 10,
          data: transferred,
          itemStyle: { color: cockpitDark ? 'hsl(240, 5%, 36%)' : 'hsl(240, 5%, 82%)', borderRadius: [3, 3, 0, 0] },
        },
      ],
    });

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [selectedDistrict, cockpitDark]);

  return (
    <div
      className={cn(
        'space-y-5 rounded-2xl transition-colors duration-300',
        cockpitDark && 'cockpit-dark p-5 -mx-2 border border-brand-400/20 shadow-lg',
      )}
    >
      {/* Deep Coastal Command Cockpit Hero */}
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="hero-coastal-dark rounded-xl p-5 sm:px-6"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[44%] opacity-45 hidden lg:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full glass-pill-dark px-3 py-0.5 text-[12px] text-brand-100">
              <Activity className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
              <span>海州市文旅市场舆情与投诉督办驾驶舱 · 实时态势</span>
            </div>
            <h1 className="text-[22px] sm:text-[24px] font-semibold text-surface leading-snug">
              全域旅游投诉协同督办概览{selectedDistrict ? ` · ${selectedDistrict}` : ''}
            </h1>
            <p className="text-[13.5px] text-brand-100/85">
              {selectedDistrict
                ? `当前已锁定「${selectedDistrict}」分辖区数据，点击下方地图可恢复全市视角`
                : '覆盖海州区、云山区、滨湖区；受理 2 工作日、办结 60 日全链路时限监测'}
            </p>
          </div>

          {/* AI for Devs Dual Export Chips (CSV / JSON) + Monochrome Noir Mode Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const header = '编号,标题,区县,类型,状态,时限\n';
                const rows = scopedCases
                  .map((c) => `${c.caseNo},"${c.title}",${c.district},${c.category},${c.status},${c.timeText}`)
                  .join('\n');
                const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `haizhou-cases-${selectedDistrict ?? 'all'}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success('已导出模拟台账 CSV');
              }}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-sm glass-pill-dark px-3 font-mono-code text-[12px] text-surface hover:bg-surface/15 transition-colors duration-150"
            >
              <span>CSV</span>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([JSON.stringify({ district: selectedDistrict ?? '全市', kpis, count: scopedCases.length }, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `haizhou-kpi-${selectedDistrict ?? 'all'}.json`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success('已导出驾驶舱指标 JSON');
              }}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-sm glass-pill-dark px-3 font-mono-code text-[12px] text-surface hover:bg-surface/15 transition-colors duration-150"
            >
              <span>JSON</span>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCockpitDark((v) => !v)}
              className="inline-flex h-8.5 items-center gap-2 rounded-sm glass-pill-dark px-3.5 text-[12.5px] font-medium text-surface hover:bg-surface/15 transition-colors duration-150"
            >
              {cockpitDark ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>纯白画廊模式</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>极简暗黑模式</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.section>

      {/* Row 1: 5 Double-Bezel KPI Bento Cards with NumberTicker + Sparklines / Radial Gauge */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5"
      >
        <div className="bento-shell">
          <div className="bento-card bento-card-hover p-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[13px] font-medium', cockpitDark ? 'text-brand-200/85' : 'text-ink-2')}>
                累计案件
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 border border-brand-200 px-2 py-0.5 text-[11px] font-num font-semibold text-brand-700">
                <TrendingUp className="h-3 w-3" />
                全域
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className={cn('text-[34px] font-bold leading-none', cockpitDark ? 'text-surface' : 'text-ink')}>
                <NumberTicker value={kpis.total} />
              </div>
              <MiniSparkline
                points={[14, 19, 17, 24, 18, kpis.total]}
                strokeColor={cockpitDark ? 'hsl(0, 0%, 96%)' : 'hsl(240, 6%, 6%)'}
                fillId="spk-total"
              />
            </div>
            <div className={cn('mt-2 text-[12px]', cockpitDark ? 'text-brand-200/65' : 'text-ink-3')}>
              三区统一建档汇总
            </div>
          </div>
        </div>

        <div className="bento-shell">
          <div className="bento-card bento-card-hover p-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[13px] font-medium', cockpitDark ? 'text-brand-200/85' : 'text-ink-2')}>
                当前在办
              </span>
              <span className="h-2 w-2 rounded-full bg-brand-500 ring-4 ring-brand-500/20" />
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className={cn('text-[34px] font-bold leading-none', cockpitDark ? 'text-brand-200' : 'text-brand-600')}>
                <NumberTicker value={kpis.active} />
              </div>
              <MiniSparkline
                points={[5, 7, 6, 9, 7, kpis.active]}
                strokeColor={cockpitDark ? 'hsl(240, 5%, 72%)' : 'hsl(240, 5%, 36%)'}
                fillId="spk-active"
              />
            </div>
            <div className={cn('mt-2 text-[12px]', cockpitDark ? 'text-brand-200/65' : 'text-ink-3')}>
              含初审、核查与调解中
            </div>
          </div>
        </div>

        <div className="bento-shell">
          <div className="bento-card bento-card-hover p-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[13px] font-medium', cockpitDark ? 'text-brand-200/85' : 'text-ink-2')}>
                临期预警
              </span>
              <span className="rounded-xs bg-warning-bg border border-warning-line px-1.5 py-0.5 text-[11px] font-medium text-warning">
                剩 &lt; 24h
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className="text-[34px] font-bold leading-none text-warning">
                <NumberTicker value={kpis.nearDue} />
              </div>
              <MiniSparkline
                points={[1, 2, 1, 3, 2, kpis.nearDue]}
                strokeColor={tokens.warning}
                fillId="spk-near"
              />
            </div>
            <div className={cn('mt-2 text-[12px]', cockpitDark ? 'text-brand-200/65' : 'text-ink-3')}>
              到期前 1 工作日自动提醒
            </div>
          </div>
        </div>

        <div className="bento-shell">
          <div className="bento-card bento-card-hover p-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[13px] font-medium', cockpitDark ? 'text-brand-200/85' : 'text-ink-2')}>
                超期督办
              </span>
              {kpis.overdue > 0 && (
                <span className="rounded-xs bg-danger-bg border border-danger-line px-1.5 py-0.5 text-[11px] font-semibold text-danger">
                  高优督办
                </span>
              )}
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div
                className={cn(
                  'text-[34px] font-bold leading-none',
                  kpis.overdue > 0 ? 'text-danger' : cockpitDark ? 'text-surface' : 'text-ink',
                )}
              >
                <NumberTicker value={kpis.overdue} />
              </div>
              <MiniSparkline
                points={[0, 1, 0, 2, 1, kpis.overdue]}
                strokeColor={tokens.danger}
                fillId="spk-overdue"
              />
            </div>
            <div className="mt-2 text-[12px] text-danger font-medium">
              需当日优先介入处置
            </div>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 bento-shell">
          <div className="bento-card bento-card-hover p-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-[13px] font-medium', cockpitDark ? 'text-brand-200/85' : 'text-ink-2')}>
                按期办结率
              </span>
              <span className="text-[12px] font-mono-code text-success font-semibold">SLA</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="text-[34px] font-bold leading-none text-success">
                <NumberTicker value={kpis.onTimeRate} suffix="%" />
              </div>
              <RadialProgressGauge percent={kpis.onTimeRate} />
            </div>
            <div className={cn('mt-2 text-[12px]', cockpitDark ? 'text-brand-200/65' : 'text-ink-3')}>
              考核基准目标 ≥ 95%
            </div>
          </div>
        </div>
      </motion.div>

      {/* Row 2: Balanced 12-col Bento Grid (7-col Topographic Map + 5-col BarList & CategoryBar) */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: 0.09, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-4"
      >
        <div className="lg:col-span-7">
          <HaizhouDistrictMap
            cases={cases}
            selectedDistrict={selectedDistrict}
            onSelectDistrict={setSelectedDistrict}
            darkMode={cockpitDark}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex-1 bento-shell">
            <section className="bento-card h-full p-5">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 className={cn('text-[16px] font-semibold', cockpitDark ? 'text-surface' : 'text-ink')}>
                  投诉热点类型分布{selectedDistrict ? ` · ${selectedDistrict}` : ''}
                </h2>
                <span className={cn('text-[12px]', cockpitDark ? 'text-brand-200/75' : 'text-ink-2')}>
                  点击下钻案件列表
                </span>
              </div>
              <BarList
                data={categoryBars}
                onSelect={() => navigate('/cases')}
              />
            </section>
          </div>

          <div className="bento-shell">
            <section className="bento-card p-5">
              <h2 className={cn('text-[16px] font-semibold mb-3', cockpitDark ? 'text-surface' : 'text-ink')}>
                在办与结案状态构成
              </h2>
              <CategoryBar segments={statusSegments} />
            </section>
          </div>
        </div>
      </motion.div>

      {/* Row 3: 8-col 6-Month Area Trend + 4-col 30-Day SLA Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-4">
        <div className="lg:col-span-8 bento-shell">
          <section className="bento-card h-full p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className={cn('text-[16px] font-semibold', cockpitDark ? 'text-surface' : 'text-ink')}>
                近 6 个月受理、按期办结与执法移送趋势{selectedDistrict ? ` · ${selectedDistrict}` : ''}
              </h2>
              <span className="text-[12px] font-mono-code text-ink-3">JUL — DEC 2026</span>
            </div>
            <div ref={trendChartRef} className="mt-2 h-[208px] w-full" />
          </section>
        </div>

        <div className="lg:col-span-4 bento-shell">
          <section className="bento-card h-full flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className={cn('text-[16px] font-semibold', cockpitDark ? 'text-surface' : 'text-ink')}>
                  时限履约健康度（30 日）
                </h2>
                <span className="rounded-full bg-success-bg border border-success-line px-2.5 py-0.5 font-num tabular-nums text-[13px] font-bold text-success">
                  {kpis.overdue === 0 ? '100%' : '93.3%'}
                </span>
              </div>
              <p className={cn('mt-1.5 text-[13px]', cockpitDark ? 'text-brand-200/75' : 'text-ink-2')}>
                每日受理 2 工作日与办结 60 日法定节点达成监测（悬停块查看明细）
              </p>
            </div>

            <div className="my-4">
              <Tracker data={trackerData} />
              <div className={cn('mt-2 flex items-center justify-between text-[12px] font-num', cockpitDark ? 'text-brand-200/65' : 'text-ink-3')}>
                <span>30 天前</span>
                <span>今日实时</span>
              </div>
            </div>

            <div className={cn('flex flex-wrap items-center gap-4 border-t pt-3 text-[12px]', cockpitDark ? 'border-brand-200/15 text-brand-200/80' : 'border-line text-ink-2')}>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-success" aria-hidden="true" />
                按期达标
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-warning" aria-hidden="true" />
                临期提醒
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-danger" aria-hidden="true" />
                超期督办
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Row 4: Double-Bezel Priority Supervision List */}
      <div className="bento-shell">
        <section className="bento-card overflow-hidden">
          <div className={cn('flex items-center justify-between px-5 py-4 border-b', cockpitDark ? 'border-brand-200/15' : 'border-line bg-subtle/35')}>
            <div>
              <h2 className={cn('text-[16px] font-semibold', cockpitDark ? 'text-surface' : 'text-ink')}>
                重点督办与临期预警清单{selectedDistrict ? `（${selectedDistrict}）` : ''}
              </h2>
              <p className={cn('mt-0.5 text-[13px]', cockpitDark ? 'text-brand-200/75' : 'text-ink-2')}>
                按剩余法定办理时限升序排列，优先置顶红色超期及高风险维权线索
              </p>
            </div>
            <span className="rounded-full inset-well px-3 py-1 font-num tabular-nums text-[12.5px] font-semibold text-ink-2">
              重点关注 {priorityCases.length} 件
            </span>
          </div>

          {priorityCases.length === 0 ? (
            <EmptyState
              title="当前区域无超期或临期案件"
              description="该区域在办案件均处于正常时限内。"
              actionLabel={selectedDistrict ? '查看全市重点案件' : undefined}
              onAction={selectedDistrict ? () => setSelectedDistrict(null) : undefined}
            />
          ) : (
            <div className={cn('divide-y', cockpitDark ? 'divide-brand-200/10' : 'divide-line')}>
              {priorityCases.map((item) => {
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
                      'group grid grid-cols-1 md:grid-cols-[168px_minmax(0,1fr)_88px_108px_144px_24px] items-center gap-2 md:gap-3 min-h-[54px] px-5 py-3 transition-colors duration-[150ms] cursor-pointer',
                      cockpitDark ? 'hover:bg-brand-900/45' : 'hover:bg-brand-50/45',
                      isOverdue && 'border-l-[3.5px] border-l-danger pl-[17px]',
                    )}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isUrgent && (
                        <Siren className="h-4 w-4 shrink-0 text-danger" aria-label="紧急案件" />
                      )}
                      <span className={cn('font-mono-code tabular-nums text-[14px] font-semibold group-hover:underline truncate', cockpitDark ? 'text-brand-200' : 'text-brand-600')}>
                        {item.caseNo}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className={cn('truncate text-[14px] font-semibold', cockpitDark ? 'text-surface' : 'text-ink')}>
                        {item.title}
                      </div>
                      <div className={cn('truncate text-[12px]', cockpitDark ? 'text-brand-200/70' : 'text-ink-2')}>
                        {item.respondentName} · {item.category}
                      </div>
                    </div>
                    <div className={cn('text-[13.5px] whitespace-nowrap', cockpitDark ? 'text-brand-100' : 'text-ink-2')}>
                      {item.district}
                    </div>
                    <div>
                      <CaseStatusBadge status={item.status} />
                    </div>
                    <div className="md:flex md:justify-end">
                      <DeadlineChip
                        text={item.timeText}
                        urgency={item.urgency}
                        paused={item.clockPaused}
                      />
                    </div>
                    <div className="hidden md:flex justify-end text-ink-2">
                      <ChevronRight className="h-4 w-4 transition-transform duration-[150ms] group-hover:translate-x-0.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
