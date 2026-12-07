import type { ComplaintCase, District } from '../types/case';
import { cn } from '../utils/cn';

interface HaizhouDistrictMapProps {
  cases: ComplaintCase[];
  selectedDistrict: District | null;
  onSelectDistrict: (district: District | null) => void;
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

/**
 * Interactive SVG District Overview for Haizhou City (海州区 / 云山区 / 滨湖区).
 * Clean Google Material palette (#FFFFFF / #E8F0FE / #1A73E8), crisp & instant with zero WebGL lag.
 */
export function HaizhouDistrictMap({
  cases,
  selectedDistrict,
  onSelectDistrict,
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

  return (
    <div className="flex flex-col rounded-xl border border-[#DADCE0] bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-medium text-[#202124]">海州市三区管辖分布</h2>
          <p className="mt-0.5 text-[12px] text-[#5F6368]">
            点击地图区域可联动筛选下方重点督办案件
          </p>
        </div>
        {selectedDistrict && (
          <button
            type="button"
            onClick={() => onSelectDistrict(null)}
            className="rounded-lg border border-[#DADCE0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1A73E8] hover:bg-[#F8F9FA]"
          >
            查看全市
          </button>
        )}
      </div>

      <div className="mt-3 relative rounded-lg border border-[#E8EAED] bg-[#F8F9FA] p-2">
        <svg
          viewBox="0 0 490 310"
          role="img"
          aria-label="海州市三区旅游投诉分布交互地图"
          className="h-[240px] w-full select-none"
        >
          {/* Subtle coordinate grid */}
          <defs>
            <pattern id="g-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#E8EAED" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="490" height="310" fill="url(#g-grid)" rx="6" />

          {/* Coastline / Lake decorative subtle label */}
          <text x="415" y="275" fill="#5F6368" fontSize="11" textAnchor="middle">
            海州湾（模拟）
          </text>

          {districts.map((item) => {
            const isSelected = selectedDistrict === item.district;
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
                  fill={isSelected ? '#1A73E8' : '#FFFFFF'}
                  stroke={isSelected ? '#1765CC' : '#1A73E8'}
                  strokeWidth={isSelected ? 2.2 : 1.3}
                  className="transition-colors duration-150 group-hover:fill-[#E8F0FE] group-focus-visible:stroke-[#041E49] group-focus-visible:stroke-[2.5]"
                  style={isSelected ? { fill: '#1A73E8' } : undefined}
                />
                <text
                  x={item.labelX}
                  y={item.labelY - 6}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="600"
                  fill={isSelected ? '#FFFFFF' : '#202124'}
                >
                  {item.district}
                </text>
                <text
                  x={item.labelX}
                  y={item.labelY + 13}
                  textAnchor="middle"
                  fontSize="12"
                  fill={isSelected ? '#E8F0FE' : '#5F6368'}
                  className="tabular-nums"
                >
                  共 {item.total} 件 · 在办 {item.active}
                </text>
                {item.urgent > 0 && (
                  <g transform={`translate(${item.labelX + 36}, ${item.labelY - 18})`}>
                    <circle r="7" fill={isSelected ? '#FFFFFF' : '#C5221F'} />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill={isSelected ? '#C5221F' : '#FFFFFF'}
                      className="tabular-nums"
                    >
                      {item.urgent}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive district summary strip */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {districts.map((item) => {
          const isSelected = selectedDistrict === item.district;
          return (
            <button
              key={item.district}
              type="button"
              onClick={() => onSelectDistrict(isSelected ? null : item.district)}
              className={cn(
                'rounded-lg border px-3 py-2 text-left transition-colors',
                isSelected
                  ? 'border-[#1A73E8] bg-[#E8F0FE]'
                  : 'border-[#E8EAED] bg-white hover:bg-[#F8F9FA]'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#202124]">{item.district}</span>
                <span className="tabular-nums text-[13px] font-medium text-[#1A73E8]">
                  {item.total}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#5F6368] truncate">{item.subLabel}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
