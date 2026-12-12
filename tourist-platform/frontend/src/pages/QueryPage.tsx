import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronRight, Inbox, Search, Smartphone, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MobileShell } from '../components/MobileShell';
import { Button } from '../components/ui/Button';
import { CaseStatusBadge } from '../components/ui/CaseStatusBadge';
import { DeadlineChip } from '../components/ui/DeadlineChip';
import { DemoBadge } from '../components/ui/DemoBanner';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { filterCasesAsync } from '../services/complaintService';
import { DEMO_PHONE, DEMO_VERIFY_CODE } from '../services/mockData';
import { useComplaintStore } from '../store/useComplaintStore';
import { ALL_STATUSES, type CaseStatus, type ComplaintCase } from '../types/complaint';
import { maskPhone } from '../utils/format';

export function QueryPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const allCases = useComplaintStore((s) => s.cases);

  const [keyword, setKeyword] = useState('');
  const [phone, setPhone] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [phonePanelOpen, setPhonePanelOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CaseStatus | '全部'>('全部');
  const [baseCases, setBaseCases] = useState<ComplaintCase[]>(allCases);
  const [loading, setLoading] = useState(false);

  const tabItems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of baseCases) {
      counts.set(c.status, (counts.get(c.status) ?? 0) + 1);
    }
    return [
      { value: '全部' as const, label: '全部', count: baseCases.length },
      ...ALL_STATUSES.map((s) => ({
        value: s,
        label: s,
        count: counts.get(s) ?? 0,
      })),
    ];
  }, [baseCases]);

  const results = useMemo(() => {
    if (statusFilter === '全部') return baseCases;
    return baseCases.filter((c) => c.status === statusFilter);
  }, [baseCases, statusFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    filterCasesAsync(allCases, {
      keyword,
      phone,
      status: '全部',
    }).then((matched) => {
      if (active) {
        setBaseCases(matched);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [allCases, keyword, phone]);

  const handleOneClickFill = () => {
    setPhone(DEMO_PHONE);
    setVerifyCode(DEMO_VERIFY_CODE);
    setCodeSent(true);
    setPhonePanelOpen(true);
    toast.success(`已填入演示手机号 ${maskPhone(DEMO_PHONE)} 与模拟验证码`);
  };

  const handleSendSimulatedCode = () => {
    if (phone.replace(/\D/g, '').length < 7) {
      toast.error('请先输入正确的手机号，或点击“一键填入”');
      return;
    }
    setCodeSent(true);
    setVerifyCode(DEMO_VERIFY_CODE);
    toast.success(`演示模拟验证码已发送：${DEMO_VERIFY_CODE}`);
  };

  const handleClearPhone = () => {
    setPhone('');
    setVerifyCode('');
    setCodeSent(false);
  };

  return (
    <MobileShell title="查询办理进度" showBack backTo="/">
      <div className="space-y-4">
        {/* Double-Bezel Search & Phone Verification Studio */}
        <div className="bento-shell">
          <div className="bento-card p-3.5 space-y-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2"
                strokeWidth={2}
              />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索编号 / 商家 / 关键词"
                aria-label="搜索编号 / 商家 / 关键词"
                className="h-11 w-full rounded-md inset-well pl-10 pr-11 text-[16px] text-ink transition-colors duration-[150ms] focus:border-brand-600 focus:bg-surface focus:outline-none"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword('')}
                  aria-label="清空搜索词"
                  className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-2 hover:bg-line"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="border-t border-line pt-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPhonePanelOpen((v) => !v)}
                  className="inline-flex min-h-[44px] items-center gap-2 text-left text-[15px] font-semibold text-ink"
                >
                  <Smartphone className="h-4 w-4 shrink-0 text-brand-600" />
                  <span>
                    {phone ? `已按手机号筛选：${maskPhone(phone)}` : '按手机号查询我的投诉'}
                  </span>
                </button>
                <DemoBadge />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onFocus={() => setPhonePanelOpen(true)}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="输入投诉预留手机号"
                  aria-label="输入投诉预留手机号"
                  className="font-num tabular-nums h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-[16px] focus:border-brand-600 focus:outline-none"
                />
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleOneClickFill}
                  className="whitespace-nowrap shrink-0"
                >
                  一键填入
                </Button>
              </div>

              {phonePanelOpen && (
                <div className="flex items-center gap-2 border-t border-line pt-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="6 位短信验证码"
                    aria-label="6 位短信验证码"
                    className="font-mono-code h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-[16px] focus:border-brand-600 focus:outline-none"
                  />
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleSendSimulatedCode}
                    className="whitespace-nowrap shrink-0"
                  >
                    {codeSent ? '已模拟发送' : '获取验证码'}
                  </Button>
                  {phone && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearPhone}
                      className="shrink-0"
                    >
                      清除
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable spring pill SegmentedTabs — zero native scrollbar */}
        <SegmentedTabs
          items={tabItems}
          value={statusFilter}
          onChange={setStatusFilter}
          variant="pill"
          size="mobile"
          scrollable
        />

        {/* Count summary */}
        <div className="flex items-center justify-between px-1 text-[14px] text-ink-2">
          <span>
            共 <strong className="font-num tabular-nums font-semibold text-ink">{results.length}</strong> 条记录
          </span>
          {loading && <span>正在检索…</span>}
        </div>

        {/* Double-Bezel Case List */}
        {results.length === 0 ? (
          <div className="bento-shell">
            <div className="bento-card flex flex-col items-center px-4 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full inset-well text-ink-2">
                <Inbox className="h-6 w-6" />
              </div>
              <p className="mt-3 text-[16px] font-semibold text-ink">
                暂无符合条件的投诉记录
              </p>
              <p className="mt-1 text-[14px] text-ink-2">
                请核对投诉编号、手机号或清空筛选条件后重试
              </p>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setKeyword('');
                  setPhone('');
                  setStatusFilter('全部');
                }}
                className="mt-4"
              >
                查看全部模拟案件
              </Button>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {results.map((item, idx) => (
              <motion.li
                key={item.id}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: Math.min(idx * 0.035, 0.18),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="bento-shell"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/case/${item.id}`)}
                  className="group bento-card bento-card-hover block w-full p-4 text-left active:scale-[0.985]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CaseStatusBadge status={item.status} />
                    <DeadlineChip
                      text={item.timeInfo.text}
                      urgency={item.timeInfo.urgency}
                    />
                  </div>

                  <h2 className="mt-2.5 line-clamp-2 text-[16px] font-semibold leading-6 text-ink group-hover:text-brand-700">
                    {item.title}
                  </h2>

                  <p className="mt-1 truncate text-[14px] text-ink-2">
                    {item.respondentName} · {item.district}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                    <span className="font-mono-code text-[12.5px] font-medium text-ink-2">
                      {item.id}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[14px] font-semibold text-brand-600">
                      <span>查看详情</span>
                      <ChevronRight className="h-4 w-4 transition-transform duration-[150ms] group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
