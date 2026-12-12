import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import * as echarts from 'echarts';
import {
  Activity,
  ChevronRight,
  Download,
  Moon,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { BarList } from '../components/ui/BarList';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { CategoryBar, type CategorySegment } from '../components/ui/CategoryBar';
import { HaizhouCoastalPanorama } from '../components/ui/CoastalArtwork';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { NumberTicker } from '../components/ui/NumberTicker';
import { Tracker } from '../components/ui/Tracker';
import { exportDashboardData, fetchDashboardOverview } from '../services/enterpriseService';
import { useEnterpriseStore } from '../store/useEnterpriseStore';
import { createBaseChartOptions } from '../styles/echartsTheme';
import type { DashboardOverview } from '../types/enterprise';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';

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
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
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
  const { cases, selectedMerchant, setSelectedMerchant, setActiveNav } = useEnterpriseStore();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [cockpitDark, setCockpitDark] = useState(false);
  const trendChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void fetchDashboardOverview(selectedMerchant).then((data) => {
      if (active) setOverview(data);
    });
    return () => {
      active = false;
    };
  }, [selectedMerchant, cases]);

  const statusSegments: CategorySegment[] = useMemo(() => {
    if (!overview) return [];
    const colorMap: Record<string, { bar: string; dot: string }> = {
      brand: { bar: 'bg-ink', dot: 'bg-ink' },
      teal: { bar: 'bg-brand-500', dot: 'bg-brand-500' },
      success: { bar: 'bg-success', dot: 'bg-success' },
      warning: { bar: 'bg-warning', dot: 'bg-warning' },
    };
    return overview.statusSegments.map((s) => {
      const style = colorMap[s.tone] ?? { bar: 'bg-ink-3', dot: 'bg-ink-3' };
      return {
        label: s.label,
        value: s.value,
        colorClass: style.bar,
        dotClass: style.dot,
      };
    });
  }, [overview]);

  const urgentCases = useMemo(() => {
    return cases
      .filter((c) => c.status === '待处理' || c.status === '协商中')
      .slice(0, 6);
  }, [cases]);

  useEffect(() => {
    const el = trendChartRef.current;
    if (!el || !overview) return;
    const chart = echarts.init(el);
    const theme = createBaseChartOptions();

    const months = overview.monthlyTrends.map((m) => m.month);
    const incoming = overview.monthlyTrends.map((m) => m.incoming);
    const settled = overview.monthlyTrends.map((m) => m.settled);
    const unsettled = overview.monthlyTrends.map((m) => m.unsettled);

    const axisLabelColor = cockpitDark ? 'hsla(0, 0%, 100%, 0.65)' : theme.axisLabelStyle.color;
    const splitLineColor = cockpitDark ? 'hsla(0, 0%, 100%, 0.10)' : theme.splitLineStyle.lineStyle.color;
    const primaryColor = cockpitDark ? '#F4F4F5' : '#09090B';
    const secondaryColor = cockpitDark ? '#A1A1AA' : '#52525B';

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
        textStyle: { ...theme.legendTextStyle, color: axisLabelColor },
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
          name: '新进反馈',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          data: incoming,
          itemStyle: { color: primaryColor },
          lineStyle: { width: 2.5, color: primaryColor },
        },
        {
          name: '达成和解',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          data: settled,
          itemStyle: { color: secondaryColor },
          lineStyle: { width: 2, color: secondaryColor },
        },
        {
          name: '未达成',
          type: 'bar',
          barWidth: 12,
          data: unsettled,
          itemStyle: { color: cockpitDark ? '#71717A' : '#D4D4D8', borderRadius: [3, 3, 0, 0] },
        },
      ],
    });

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [overview, cockpitDark]);

  if (!overview) {
    return (
      <div className="space-y-4">
        <div className="h-32 w-full rounded-xl bg-subtle animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-surface border border-line animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="hero-coastal-dark rounded-xl p-5 sm:p-6"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[44%] opacity-40 hidden lg:block">
          <HaizhouCoastalPanorama />
        </div>
        <div className="hero-grid-overlay absolute inset-0" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full glass-pill-dark px-3 py-1 text-[12px] text-brand-100">
              <Activity className="h-3.5 w-3.5 text-teal-line" aria-hidden="true" />
              <span>企业直连协商指标 · {overview.enterpriseName}</span>
            </div>
            <h1 className="text-[22px] font-semibold text-surface">企业客诉响应与和解看板</h1>
            <p className="text-[13.5px] text-brand-100/85">
              聚焦 24 小时首次响应时效、协商和解成功率与高频消费争议分类，辅助商户源头改进服务体验。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCockpitDark((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm glass-pill-dark px-3 text-[13px] text-surface hover:bg-surface/20"
            >
              {cockpitDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{cockpitDark ? '亮色图表' : '大屏对比'}</span>
            </button>

            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                void exportDashboardData('csv', selectedMerchant);
                toast.success('已导出工单台账 CSV');
              }}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              导出 CSV
            </Button>

            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                void exportDashboardData('json', selectedMerchant);
                toast.success('已导出看板指标 JSON');
              }}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              导出 JSON
            </Button>
          </div>
        </div>
      </motion.section>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bento-shell">
          <div className="bento-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] text-ink-2">反馈工单总量</div>
              <div className="mt-1 text-[28px] font-bold text-ink leading-none">
                <NumberTicker value={overview.kpis.total} />
              </div>
              <div className="mt-1.5 text-[12px] text-ink-3 font-num tabular-nums">
                待处理 {overview.kpis.pending} · 协商中 {overview.kpis.negotiating}
              </div>
            </div>
            <MiniSparkline
              points={overview.monthlyTrends.map((m) => m.incoming)}
              strokeColor="#09090B"
              fillId="spark-total"
            />
          </div>
        </div>

        <div className="bento-shell">
          <div className="bento-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] text-ink-2">24h 响应达标率</div>
              <div className="mt-1 text-[28px] font-bold text-ink leading-none">
                <NumberTicker value={overview.kpis.responseOnTimeRate} suffix="%" />
              </div>
              <div className="mt-1.5 text-[12px] text-ink-3 font-num tabular-nums">
                超期 {overview.kpis.overdue} · 临期 {overview.kpis.nearDue}
              </div>
            </div>
            <RadialProgressGauge percent={overview.kpis.responseOnTimeRate} />
          </div>
        </div>

        <div className="bento-shell">
          <div className="bento-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] text-ink-2">协商和解成功率</div>
              <div className="mt-1 text-[28px] font-bold text-success leading-none">
                <NumberTicker value={overview.kpis.settlementRate} suffix="%" />
              </div>
              <div className="mt-1.5 text-[12px] text-ink-3 font-num tabular-nums">
                已和解 {overview.kpis.settled} · 未达成 {overview.kpis.unsettled}
              </div>
            </div>
            <RadialProgressGauge percent={overview.kpis.settlementRate} />
          </div>
        </div>

        <div className="bento-shell">
          <div className="bento-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12.5px] text-ink-2">累计达成退赔总额</div>
              <div className="mt-1 text-[24px] font-bold text-ink font-num tabular-nums leading-tight">
                {formatCurrency(overview.kpis.totalRefundAmount)}
              </div>
              <div className="mt-1.5 text-[12px] text-ink-3">仅统计已签署和解工单</div>
            </div>
            <TrendingUp className="h-6 w-6 text-ink-3 shrink-0" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Charts & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          <div className="bento-shell">
            <section
              className={cn(
                'bento-card p-5 space-y-3 transition-colors duration-200',
                cockpitDark && 'bg-ink text-surface border-ink',
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className={cn('text-[15px] font-semibold', cockpitDark ? 'text-surface' : 'text-ink')}>
                  近 6 个月客诉协商趋势
                </h2>
                <span className={cn('text-[12px] font-mono-code', cockpitDark ? 'text-brand-200' : 'text-ink-3')}>
                  6M RESOLUTION TREND
                </span>
              </div>
              <div ref={trendChartRef} className="h-[240px] w-full" />
            </section>
          </div>

          <div className="bento-shell">
            <section className="bento-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink">近 30 日 24h 首次响应达标记录</h2>
                <span className="text-[12px] text-ink-2">悬停查看每日明细</span>
              </div>
              <Tracker
                data={overview.slaTracker30d.map((d) => ({
                  key: d.dateLabel,
                  tone: d.tone,
                  tooltip: d.tooltip,
                }))}
              />
              <CategoryBar segments={statusSegments} />
            </section>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bento-shell">
            <section className="bento-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink">涉诉问题类别分布</h2>
                <span className="text-[12px] text-ink-2">五大标准分类</span>
              </div>
              <BarList data={overview.categoryStats} />
            </section>
          </div>

          <div className="bento-shell">
            <section className="bento-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink">入驻商家工单对比（点击切换视角）</h2>
              </div>
              <BarList
                data={overview.merchantRanks.slice(0, 6).map((m) => ({
                  name: m.merchant,
                  value: m.total,
                  hint: `件 · 已和解 ${m.settled}`,
                }))}
                onSelect={(merchantName) => {
                  setSelectedMerchant(merchantName);
                  toast.success(`已切换至「${merchantName}」视角`);
                }}
              />
            </section>
          </div>
        </div>
      </div>

      {/* Priority Queue */}
      <div className="bento-shell">
        <section className="bento-card overflow-hidden">
          <div className="px-5 py-3 border-b border-line flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-ink">当前在途待跟进工单</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setActiveNav('pending');
                navigate('/');
              }}
              rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
            >
              进入工单台账
            </Button>
          </div>

          <div className="divide-y divide-line">
            {urgentCases.length === 0 ? (
              <div className="p-6 text-center text-[13.5px] text-ink-2">
                当前视角下所有工单均已闭环完结。
              </div>
            ) : (
              urgentCases.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(`/respond/${item.token}`)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-4 text-left hover:bg-subtle/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-[12.5px] font-semibold text-ink">
                        {item.id}
                      </span>
                      <CaseStatusBadge status={item.status} />
                      <DeadlineChip text={item.deadlineText} tone={item.deadlineTone} />
                    </div>
                    <div className="mt-1 text-[14px] font-medium text-ink truncate">
                      {item.title}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-3">
                    <span className="font-num tabular-nums font-bold text-ink">
                      {formatCurrency(item.claimAmount)}
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-3" />
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
