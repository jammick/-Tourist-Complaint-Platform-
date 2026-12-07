import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { BarChart3, FileText, Search, UserCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { StatusDot } from './StatusDot';
import { TimeLabel } from './TimeLabel';

export function CommandPalette() {
  const navigate = useNavigate();
  const cases = useAppStore((s) => s.cases);
  const cmdOpen = useAppStore((s) => s.cmdOpen);
  const setCmdOpen = useAppStore((s) => s.setCmdOpen);
  const setRole = useAppStore((s) => s.setRole);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(!cmdOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cmdOpen, setCmdOpen]);

  return (
    <Dialog.Root open={cmdOpen} onOpenChange={setCmdOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#202124]/35" />
        <Dialog.Content
          aria-label="快捷检索"
          className="fixed left-1/2 top-[14%] z-50 w-[92vw] max-w-[600px] -translate-x-1/2 overflow-hidden rounded-2xl border border-[#DADCE0] bg-white shadow-[0_12px_32px_rgba(32,33,36,0.22)]"
        >
          <Dialog.Title className="sr-only">全局案件快捷检索</Dialog.Title>
          <Command className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-[#E8EAED] px-4 py-3">
              <Search className="h-4 w-4 text-[#5F6368] shrink-0" />
              <Command.Input
                autoFocus
                placeholder="输入案件编号、被投诉企业、投诉概要或区县..."
                className="w-full bg-transparent text-[14px] text-[#202124] placeholder:text-[#5F6368] focus:outline-none"
              />
              <kbd className="rounded border border-[#DADCE0] bg-[#F8F9FA] px-1.5 py-0.5 text-[11px] text-[#5F6368]">
                ESC
              </kbd>
            </div>
            <Command.List className="max-h-[380px] overflow-y-auto p-2">
              <Command.Empty className="py-10 text-center text-[13px] text-[#5F6368]">
                未检索到匹配的案件或快捷操作
              </Command.Empty>

              <Command.Group heading="案件直达" className="px-2 py-1 text-[12px] font-medium text-[#5F6368]">
                {cases.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={`${item.caseNo} ${item.title} ${item.respondentName} ${item.district} ${item.category}`}
                    onSelect={() => {
                      setCmdOpen(false);
                      navigate(`/cases/${item.id}`);
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#202124] aria-selected:bg-[#E8F0FE]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums font-medium text-[#1A73E8]">{item.caseNo}</span>
                        <span className="text-[12px] text-[#5F6368]">{item.district}</span>
                        <StatusDot status={item.status} className="text-[12px]" />
                      </div>
                      <p className="mt-0.5 truncate text-[#202124]">{item.title}</p>
                    </div>
                    <TimeLabel text={item.timeText} urgency={item.urgency} paused={item.clockPaused} />
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="页面与角色" className="mt-2 px-2 py-1 text-[12px] font-medium text-[#5F6368]">
                <Command.Item
                  value="案件中心 cases"
                  onSelect={() => {
                    setCmdOpen(false);
                    navigate('/cases');
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-[#202124] aria-selected:bg-[#E8F0FE]"
                >
                  <FileText className="h-4 w-4 text-[#5F6368]" />
                  <span>前往案件中心</span>
                </Command.Item>
                <Command.Item
                  value="数据概览 dashboard 驾驶舱"
                  onSelect={() => {
                    setCmdOpen(false);
                    navigate('/dashboard');
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-[#202124] aria-selected:bg-[#E8F0FE]"
                >
                  <BarChart3 className="h-4 w-4 text-[#5F6368]" />
                  <span>前往数据概览</span>
                </Command.Item>
                {(['受理员', '承办员', '督办领导'] as const).map((r) => (
                  <Command.Item
                    key={r}
                    value={`切换角色 ${r}`}
                    onSelect={() => {
                      setRole(r);
                      setCmdOpen(false);
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-[#202124] aria-selected:bg-[#E8F0FE]"
                  >
                    <UserCheck className="h-4 w-4 text-[#5F6368]" />
                    <span>切换演示角色：{r}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
