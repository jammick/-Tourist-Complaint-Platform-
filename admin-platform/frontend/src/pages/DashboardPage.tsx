import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as echarts from 'echarts';
import { ChevronRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { District } from '../types/case';
import { cn } from '../utils/cn';
import { HaizhouDistrictMap } from '../components/HaizhouDistrictMap';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import { EmptyState } from '../components/EmptyState';

export function DashboardPage() {
  const navigate = useNavigate();
  const cases = useAppStore((s) => s.cases);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);

  const categoryChartRef = useRef<HTMLDivElement>(null);
  const trendChartRef = useRef<HTMLDivElement>(null);

  // 5 live-aggregated KPIs
  const kpis = useMemo(() => {
    const scope = selectedDistrict ? cases.filter((c) => c.district === selectedDistrict) : cases;
    const total = scope.length;
    const active = scope.filter((c) => c.status !== '已结案' && c.status !== '已移送').length;
    const nearDue = scope.filter((c) => c.urgency === 'near_due').length;
    const overdue = scope.filter((c) => c.urgency === 'overdue').length;
    const closed = scope.filter((c) => c.status === '已结案').length;
    const resolved = scope.filter((c) => c.status === '已结案' || c.status === '已移送').length;
    const onTimeRate = resolved > 0 ? Math.round((closed / resolved) * 100) : 100;
    return { total, active, nearDue, overdue, onTimeRate };
  }, [cases, selectedDistrict]);

  // Filtered urgent / near-due cases for supervision list
  const priorityCases = useMemo(() => {
    return cases
      .filter((c) => {
        if (selectedDistrict && c.district !== selectedDistrict) return false;
        return c.urgency === 'overdue' || c.urgency === 'near_due' || c.status === '待受理';
      })
      .sort((a, b) => a.remainingHours - b.remainingHours);
  }, [cases, selectedDistrict]);

  // Chart 1: Complaint Category Distribution (Horizontal Bar)
  useEffect(() => {
    const el = categoryChartRef.current;
    if (!el) return;
    const chart = echarts.init(el);

    const scope = selectedDistrict ? cases.filter((c) => c.district === selectedDistrict) : cases;
    const counts = new Map<string, number>();
    for (const c of scope) {
      counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    }
    const sorted = Array.from(counts.entries()).sort((a, b) => a[1] - b[1]);

    chart.setOption({
      animationDuration: 320,
      grid: { top: 12, right: 28, bottom: 20, left: 96 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'none' },
        backgroundColor: '#FFFFFF',
        borderColor: '#DADCE0',
        textStyle: { color: '#202124', fontSize: 12 },
      },
      xAxis: {
        type: 'value',
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#E8EAED' } },
        axisLabel: { color: '#5F6368', fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        data: sorted.map(([k]) => k),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#202124', fontSize: 12 },
      },
      series: [
        {
          name: '案件数',
          type: 'bar',
          barWidth: 16,
          data: sorted.map(([, v]) => v),
          itemStyle: { color: '#1A73E8', borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: 'right', color: '#5F6368', fontSize: 11 },
        },
      ],
    });

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [cases, selectedDistrict]);

  // Chart 2: 6-Month Acceptance & Closure Trend
  useEffect(() => {
    const el = trendChartRef.current;
    if (!el) return;
    const chart = echarts.init(el);

    const factor = selectedDistrict === '海州区' ? 0.45 : selectedDistrict === '云山区' ? 0.28 : selectedDistrict === '滨湖区' ? 0.27 : 1;
    const months = ['7月', '8月', '9月', '10月', '11月', '12月'];
    const accepted = [26, 34, 29, 41, 22, 12].map((n) => Math.max(1, Math.round(n * factor)));
    const closed = [24, 31, 28, 38, 20, 9].map((n) => Math.max(1, Math.round(n * factor)));
    const transferred = [2, 3, 1, 3, 2, 1].map((n) => Math.max(0, Math.round(n * factor)));

    chart.setOption({
      animationDuration: 320,
      grid: { top: 34, right: 16, bottom: 24, left: 36 },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: '#5F6368', fontSize: 12 },
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#FFFFFF',
        borderColor: '#DADCE0',
        textStyle: { color: '#202124', fontSize: 12 },
      },
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: '#E8EAED' } },
        axisTick: { show: false },
        axisLabel: { color: '#5F6368', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#E8EAED' } },
        axisLabel: { color: '#5F6368', fontSize: 11 },
      },
      series: [
        {
          name: '受理量',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          data: accepted,
          itemStyle: { color: '#1A73E8' },
          lineStyle: { width: 2, color: '#1A73E8' },
        },
        {
          name: '按期办结',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          data: closed,
          itemStyle: { color: '#137333' },
          lineStyle: { width: 2, color: '#137333' },
        },
        {
          name: '移送执法',
          type: 'bar',
          barWidth: 10,
          data: transferred,
          itemStyle: { color: '#E37400', borderRadius: [3, 3, 0, 0] },
        },
      ],
    });

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [selectedDistrict]);

  return (
    <div className="px-6 py-6 max-w-[1360px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-medium text-[#202124]">数据概览</h1>
          <p className="mt-0.5 text-[13px] text-[#5F6368]">
            {selectedDistrict ? `当前筛选：${selectedDistrict}（点击地图可恢复全市汇总）` : '海州市全域旅游投诉受理与时限督办实时汇总'}
          </p>
        </div>
        <span className="text-[12px] text-[#5F6368]">统计口径：实时聚合本地模拟数据</span>
      </div>

      {/* 5 Live-Aggregated KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-xl border border-[#DADCE0] bg-white px-4 py-3.5">
          <div className="text-[12px] text-[#5F6368]">累计案件</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#202124] tabular-nums">
            {kpis.total}
          </div>
        </div>
        <div className="rounded-xl border border-[#DADCE0] bg-white px-4 py-3.5">
          <div className="text-[12px] text-[#5F6368]">当前在办</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#1A73E8] tabular-nums">
            {kpis.active}
          </div>
        </div>
        <div className="rounded-xl border border-[#DADCE0] bg-white px-4 py-3.5">
          <div className="text-[12px] text-[#5F6368]">临期预警</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#B06000] tabular-nums">
            {kpis.nearDue}
          </div>
        </div>
        <div className="rounded-xl border border-[#DADCE0] bg-white px-4 py-3.5">
          <div className="text-[12px] text-[#5F6368]">超期督办</div>
          <div
            className={cn(
              'mt-1.5 text-[24px] font-medium tabular-nums',
              kpis.overdue > 0 ? 'text-[#C5221F]' : 'text-[#202124]'
            )}
          >
            {kpis.overdue}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#DADCE0] bg-white px-4 py-3.5">
          <div className="text-[12px] text-[#5F6368]">按期办结率</div>
          <div className="mt-1.5 text-[24px] font-medium text-[#137333] tabular-nums">
            {kpis.onTimeRate}%
          </div>
        </div>
      </div>

      {/* District Interactive Map + 2 Google-Palette ECharts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <HaizhouDistrictMap
            cases={cases}
            selectedDistrict={selectedDistrict}
            onSelectDistrict={setSelectedDistrict}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 gap-5">
          <div className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <h2 className="text-[15px] font-medium text-[#202124]">
              投诉类型分布{selectedDistrict ? ` · ${selectedDistrict}` : ''}
            </h2>
            <div ref={categoryChartRef} className="mt-2 h-[180px] w-full" />
          </div>

          <div className="rounded-xl border border-[#DADCE0] bg-white p-5">
            <h2 className="text-[15px] font-medium text-[#202124]">
              近 6 个月受理与办结趋势{selectedDistrict ? ` · ${selectedDistrict}` : ''}
            </h2>
            <div ref={trendChartRef} className="mt-2 h-[180px] w-full" />
          </div>
        </div>
      </div>

      {/* Filtered Urgent / Near-Due / Pending Supervision List */}
      <section className="rounded-xl border border-[#DADCE0] bg-white overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E8EAED]">
          <div>
            <h2 className="text-[15px] font-medium text-[#202124]">
              重点督办与临期案件{selectedDistrict ? `（${selectedDistrict}）` : ''}
            </h2>
            <p className="text-[12px] text-[#5F6368]">
              优先展示超期红色预警、临期提醒及待受理案件
            </p>
          </div>
          <span className="tabular-nums text-[12px] text-[#5F6368]">
            共 {priorityCases.length} 件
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
          <div className="divide-y divide-[#E8EAED]">
            {priorityCases.map((item) => {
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
                    'grid grid-cols-1 md:grid-cols-[152px_minmax(0,1fr)_96px_104px_124px_24px] items-center gap-2 md:gap-3 px-5 py-3.5 hover:bg-[#F1F3F4] transition-colors cursor-pointer',
                    isOverdue && 'border-l-[3px] border-l-[#C5221F] pl-[17px]'
                  )}
                >
                  <div className="tabular-nums text-[13px] font-medium text-[#1A73E8]">
                    {item.caseNo}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-medium text-[#202124]">
                      {item.title}
                    </div>
                    <div className="truncate text-[12px] text-[#5F6368]">
                      {item.respondentName} · {item.category}
                    </div>
                  </div>
                  <div className="text-[13px] text-[#5F6368]">{item.district}</div>
                  <div>
                    <StatusDot status={item.status} />
                  </div>
                  <div className="md:text-right">
                    <TimeLabel
                      text={item.timeText}
                      urgency={item.urgency}
                      paused={item.clockPaused}
                    />
                  </div>
                  <div className="hidden md:flex justify-end text-[#5F6368]">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
