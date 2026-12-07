import { useEffect, useState } from 'react';
import { ChevronRight, Search, Smartphone, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MobileShell } from '../components/MobileShell';
import { StatusDot } from '../components/StatusDot';
import { TimeLabel } from '../components/TimeLabel';
import { filterCasesAsync } from '../services/complaintService';
import { DEMO_PHONE, DEMO_VERIFY_CODE } from '../services/mockData';
import { useComplaintStore } from '../store/useComplaintStore';
import { ALL_STATUSES, type CaseStatus, type ComplaintCase } from '../types/complaint';
import { cn } from '../utils/cn';
import { maskPhone } from '../utils/format';

export function QueryPage() {
  const navigate = useNavigate();
  const allCases = useComplaintStore((s) => s.cases);

  const [keyword, setKeyword] = useState('');
  const [phone, setPhone] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [phonePanelOpen, setPhonePanelOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CaseStatus | '全部'>('全部');
  const [results, setResults] = useState<ComplaintCase[]>(allCases);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    filterCasesAsync(allCases, {
      keyword,
      phone,
      status: statusFilter,
    }).then((matched) => {
      if (active) {
        setResults(matched);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [allCases, keyword, phone, statusFilter]);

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
        {/* Google pill search input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5F6368]"
            strokeWidth={2}
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索投诉编号、商家名称或关键词"
            aria-label="搜索投诉编号、商家名称或关键词"
            className="h-12 w-full rounded-full border border-[#DADCE0] bg-[#F8F9FA] pl-11 pr-10 text-[16px] text-[#202124] transition-colors focus:border-[#1A73E8] focus:bg-white focus:outline-none"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              aria-label="清空搜索词"
              className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#5F6368] hover:bg-[#E8EAED]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Phone + simulated code bar */}
        <div className="rounded-2xl border border-[#DADCE0] bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPhonePanelOpen((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-2 text-left text-[14px] font-medium text-[#202124]"
            >
              <Smartphone className="h-4 w-4 text-[#1A73E8]" />
              <span>
                {phone ? `按手机号筛选：${maskPhone(phone)}` : '按手机号查询我的投诉'}
              </span>
            </button>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-[#F1F3F4] px-1.5 py-0.5 text-[11px] text-[#5F6368]">
                演示模拟
              </span>
              <button
                type="button"
                onClick={handleOneClickFill}
                className="inline-flex min-h-[36px] items-center rounded-full px-2.5 text-[13px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE]"
              >
                一键填入
              </button>
            </div>
          </div>

          {phonePanelOpen && (
            <div className="mt-3 space-y-2.5 border-t border-[#E8EAED] pt-3">
              <div className="flex gap-2">
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="请输入投诉预留手机号"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[#DADCE0] bg-white px-3 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                />
                {phone && (
                  <button
                    type="button"
                    onClick={handleClearPhone}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-[#DADCE0] px-3 text-[13px] text-[#5F6368] hover:bg-[#F8F9FA]"
                  >
                    清除
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="6 位短信验证码"
                  className="font-mono-code h-11 min-w-0 flex-1 rounded-xl border border-[#DADCE0] bg-white px-3 text-[16px] focus:border-[#1A73E8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSendSimulatedCode}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F0FE] px-3.5 text-[14px] font-medium text-[#1A73E8] transition-colors hover:bg-[#D3E3FD]"
                >
                  {codeSent ? '已模拟发送' : '获取验证码'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 5-status filter chips */}
        <div
          role="tablist"
          aria-label="按案件状态筛选"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {(['全部', ...ALL_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors',
                  active
                    ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                    : 'border-[#DADCE0] bg-white text-[#5F6368] hover:bg-[#F8F9FA]',
                )}
              >
                {status}
              </button>
            );
          })}
        </div>

        {/* Count summary */}
        <div className="flex items-center justify-between px-0.5 text-[13px] text-[#5F6368]">
          <span>
            共 <strong className="tabular-nums font-medium text-[#202124]">{results.length}</strong> 条记录
          </span>
          {loading && <span>正在检索…</span>}
        </div>

        {/* Case list */}
        {results.length === 0 ? (
          <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] px-4 py-10 text-center">
            <p className="text-[15px] font-medium text-[#202124]">
              未找到匹配的投诉记录
            </p>
            <p className="mt-1 text-[13px] text-[#5F6368]">
              请核对投诉编号或清空筛选条件后重试
            </p>
            <button
              type="button"
              onClick={() => {
                setKeyword('');
                setPhone('');
                setStatusFilter('全部');
              }}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-full border border-[#DADCE0] bg-white px-5 text-[14px] font-medium text-[#1A73E8] hover:bg-[#E8F0FE]"
            >
              查看全部模拟案件
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/case/${item.id}`)}
                  className="block w-full rounded-2xl border border-[#DADCE0] bg-white p-4 text-left transition-colors hover:border-[#1A73E8] hover:bg-[#F8F9FA] active:bg-[#E8F0FE]/40"
                >
                  {/* Top row: StatusDot + TimeLabel */}
                  <div className="flex items-center justify-between gap-2">
                    <StatusDot status={item.status} />
                    <TimeLabel timeInfo={item.timeInfo} />
                  </div>

                  {/* Title */}
                  <h2 className="mt-2 line-clamp-2 text-[16px] font-medium leading-6 text-[#202124]">
                    {item.title}
                  </h2>

                  {/* Merchant & district */}
                  <p className="mt-1 truncate text-[13px] text-[#5F6368]">
                    {item.respondentName} · {item.district}
                  </p>

                  {/* Footer: monospace ID + arrow */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#E8EAED] pt-2.5">
                    <span className="font-mono-code text-[12px] text-[#5F6368]">
                      {item.id}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#1A73E8]">
                      查看详情
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
