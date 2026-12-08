import type { ComplaintCase, District } from '../types/case';
import { cn } from '../utils/cn';
import { tokens } from '../styles/tokens';

interface HaizhouDistrictMapProps {
  cases: ComplaintCase[];
  selectedDistrict: District | null;
  onSelectDistrict: (district: District | null) => void;
  darkMode?: boolean;
  className?: string;
}

interface DistrictMetric {
  district: District;
  total: number;
  active: number;
  urgent: number;
  path: string;
  labelX: number;
  labelY: number;
  subLabel: string;
}

function getDistrictFill(
  total: number,
  maxTotal: number,
  isSelected: boolean,
  darkMode: boolean,
): string {
  if (isSelected) return darkMode ? 'hsl(0, 0%, 96%)' : 'hsl(240, 6%, 6%)';
  const ratio = maxTotal > 0 ? total / maxTotal : 0;
  if (darkMode) {
    if (ratio >= 0.85) return 'hsl(240, 5%, 24%)';
    if (ratio >= 0.65) return 'hsl(240, 5%, 18%)';
    return 'hsl(240, 6%, 13%)';
  }
  if (ratio >= 0.85) return 'hsl(240, 5%, 84%)';
  if (ratio >= 0.65) return 'hsl(240, 5%, 90%)';
  return 'hsl(240, 5%, 96%)';
}

/**
 * Interactive Topographic Coastal Map for Haizhou City (海州区 / 云山区 / 滨湖区).
 */
export function HaizhouDistrictMap({
  cases,
  selectedDistrict,
  onSelectDistrict,
  darkMode = false,
  className,
}: HaizhouDistrictMapProps) {
  const buildStats = (d: District) => {
    const list = cases.filter((c) => c.district === d);
    const active = list.filter((c) => c.status !== '已结案' && c.status !== '已移送').length;
    const urgent = list.filter((c) => c.urgency === 'overdue' || c.urgency === 'near_due').length;
    return { total: list.length, active, urgent };
  };

  const hz = buildStats('海州区');
  const ys = buildStats('云山区');
  const bh = buildStats('滨湖区');

  const districts: DistrictMetric[] = [
    {
      district: '云山区',
      ...ys,
      path: 'M 42 54 L 186 24 L 284 72 L 252 152 L 154 166 L 56 132 Z',
      labelX: 162,
      labelY: 96,
      subLabel: '山地景区 · 民宿集群',
    },
    {
      district: '海州区',
      ...hz,
      path: 'M 284 72 L 424 58 L 456 154 L 386 238 L 260 218 L 252 152 Z',
      labelX: 354,
      labelY: 146,
      subLabel: '主城滨海 · 酒店商圈',
    },
    {
      district: '滨湖区',
      ...bh,
      path: 'M 56 132 L 154 166 L 252 152 L 260 218 L 214 282 L 74 268 L 36 202 Z',
      labelX: 150,
      labelY: 222,
      subLabel: '湿地游船 · 度假酒店',
    },
  ];

  const maxTotal = Math.max(1, ...districts.map((d) => d.total));

  return (
    <div className={cn('bento-shell h-full', className)}>
      <div className="bento-card flex h-full flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className={cn('text-[16px] font-semibold', darkMode ? 'text-surface' : 'text-ink')}>
              海州市三区管辖态势图
            </h2>
            <p className={cn('mt-0.5 text-[13px]', darkMode ? 'text-brand-200/80' : 'text-ink-2')}>
              点击任一辖区可联动下钻全页 KPI、趋势图与重点督办案件
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className={cn('hidden sm:flex items-center gap-1.5 text-[12px]', darkMode ? 'text-brand-200/80' : 'text-ink-2')}>
              <span>低密</span>
              <span className="inline-flex h-2.5 gap-0.5" aria-hidden="true">
                <span className="w-3 rounded-xs bg-brand-50 border border-brand-200" />
                <span className="w-3 rounded-xs bg-brand-100" />
                <span className="w-3 rounded-xs bg-brand-200" />
                <span className="w-3 rounded-xs bg-brand-600" />
              </span>
              <span>高密</span>
            </div>
            {selectedDistrict && (
              <button
                type="button"
                onClick={() => onSelectDistrict(null)}
                className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[12px] font-semibold text-brand-700 hover:bg-brand-100"
              >
                恢复全市
              </button>
            )}
          </div>
        </div>

        {/* Topographic Nautical Map Frame */}
        <div
          className={cn(
            'mt-3 relative flex-1 flex items-center rounded-lg overflow-hidden border p-2.5',
            darkMode
              ? 'border-brand-400/20 bg-navy-950/80'
              : 'inset-well',
          )}
        >
          <svg
            viewBox="0 0 490 310"
            role="img"
            aria-label="海州市三区旅游投诉分布交互地图"
            className="h-[252px] w-full select-none"
          >
            <defs>
              <filter id="hz-map-shadow" x="-10%" y="-10%" width="125%" height="125%">
                <feDropShadow
                  dx="0"
                  dy="6"
                  stdDeviation="6"
                  floodColor={darkMode ? 'rgba(0,0,0,0.55)' : 'rgba(12,47,87,0.14)'}
                />
              </filter>
            </defs>

            {/* Nautical Grid & Bathymetry Contours */}
            {[60, 120, 180, 240].map((y) => (
              <line
                key={y}
                x1="12"
                y1={y}
                x2="478"
                y2={y}
                stroke={darkMode ? 'hsla(0, 0%, 100%, 0.06)' : 'hsla(240, 6%, 10%, 0.07)'}
                strokeDasharray="3 5"
              />
            ))}
            <path
              d="M 380 18 Q 485 110 474 298 L 490 310 L 240 310 Q 345 275 398 228 Q 465 152 436 48 Z"
              fill={darkMode ? 'hsla(0, 0%, 100%, 0.04)' : 'hsla(240, 6%, 10%, 0.04)'}
            />
            <path
              d="M 284 298 Q 382 264 436 196 Q 474 136 462 56"
              fill="none"
              stroke={darkMode ? 'hsla(0, 0%, 100%, 0.18)' : 'hsla(240, 6%, 10%, 0.22)'}
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />

            <text
              x="416"
              y="272"
              fill={darkMode ? 'hsla(0, 0%, 100%, 0.55)' : tokens.ink2}
              fontSize="11.5"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
            >
              HAIZHOU BAY · 海州湾
            </text>
            <text
              x="416"
              y="288"
              fill={darkMode ? 'hsla(210, 40%, 75%, 0.5)' : tokens.ink3}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
            >
              34°36′N · 119°13′E
            </text>

            {/* District Polygons */}
            <g filter="url(#hz-map-shadow)">
              {districts.map((item) => {
                const isSelected = selectedDistrict === item.district;
                const fill = getDistrictFill(item.total, maxTotal, isSelected, darkMode);
                return (
                  <g
                    key={item.district}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${item.district}，共 ${item.total} 件案件，其中临期或超期 ${item.urgent} 件`}
                    onClick={() => onSelectDistrict(isSelected ? null : item.district)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectDistrict(isSelected ? null : item.district);
                      }
                    }}
                    className="cursor-pointer outline-none group"
                  >
                    <path
                      d={item.path}
                      fill={fill}
                      stroke={
                        isSelected
                          ? darkMode
                            ? 'hsl(0, 0%, 100%)'
                            : 'hsl(240, 6%, 6%)'
                          : darkMode
                            ? 'hsla(0, 0%, 100%, 0.22)'
                            : 'hsl(0, 0%, 100%)'
                      }
                      strokeWidth={isSelected ? 2.4 : 1.8}
                      className="transition-[opacity,stroke] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-90"
                    />
                    <text
                      x={item.labelX}
                      y={item.labelY - 6}
                      textAnchor="middle"
                      fontSize="14.5"
                      fontWeight="700"
                      fill={
                        darkMode
                          ? isSelected
                            ? tokens.ink
                            : tokens.surface
                          : isSelected
                            ? tokens.surface
                            : tokens.ink
                      }
                    >
                      {item.district}
                    </text>
                    <text
                      x={item.labelX}
                      y={item.labelY + 13}
                      textAnchor="middle"
                      fontSize="12"
                      fill={
                        darkMode
                          ? isSelected
                            ? tokens.ink2
                            : 'hsla(0, 0%, 100%, 0.7)'
                          : isSelected
                            ? 'hsla(0, 0%, 100%, 0.8)'
                            : tokens.ink2
                      }
                      className="font-num tabular-nums"
                    >
                      共 {item.total} 件 · 在办 {item.active}
                    </text>
                    {item.urgent > 0 && (
                      <g transform={`translate(${item.labelX + 44}, ${item.labelY - 19})`}>
                        <circle
                          r="12"
                          fill="hsla(0, 78%, 52%, 0.22)"
                        />
                        <circle r="8.5" fill={isSelected ? tokens.surface : tokens.danger} />
                        <text
                          y="3.8"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill={isSelected ? tokens.danger : tokens.surface}
                          className="font-num tabular-nums"
                        >
                          {item.urgent}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Interactive District Bento Pill Cards */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {districts.map((item) => {
            const isSelected = selectedDistrict === item.district;
            return (
              <button
                key={item.district}
                type="button"
                onClick={() => onSelectDistrict(isSelected ? null : item.district)}
                className={cn(
                  'rounded-md border px-3 py-2.5 text-left transition-[border-color,background-color,transform] duration-[150ms] active:scale-[0.99]',
                  isSelected
                    ? darkMode
                      ? 'border-brand-400 bg-brand-900/70 text-surface'
                      : 'border-brand-600 bg-brand-50 shadow-2xs'
                    : darkMode
                      ? 'border-brand-200/15 bg-navy-950/55 hover:border-brand-400/40'
                      : 'border-line bg-surface hover:border-brand-400 hover:bg-brand-50/35',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn('text-[14px] font-semibold', darkMode ? 'text-surface' : 'text-ink')}>
                    {item.district}
                  </span>
                  <span className={cn('font-num tabular-nums text-[15px] font-bold', darkMode ? 'text-brand-200' : 'text-brand-600')}>
                    {item.total}
                  </span>
                </div>
                <p className={cn('mt-0.5 text-[12px] truncate', darkMode ? 'text-brand-200/70' : 'text-ink-2')}>
                  {item.subLabel}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
