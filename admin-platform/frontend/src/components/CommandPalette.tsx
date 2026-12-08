import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { BarChart3, FileText, Search, UserCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { CaseStatusBadge } from './ui/CaseStatusBadge';
import { DeadlineChip } from './ui/DeadlineChip';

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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/35" />
        <Dialog.Content
          aria-label="快捷检索"
          className="fixed left-1/2 top-[14%] z-50 w-[92vw] max-w-[600px] -translate-x-1/2 overflow-hidden rounded-lg border border-line-strong bg-surface shadow-lg"
        >
          <Dialog.Title className="sr-only">全局案件快捷检索</Dialog.Title>
          <Command className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="h-4 w-4 text-ink-2 shrink-0" />
              <Command.Input
                autoFocus
                placeholder="输入案件编号、被投诉企业、投诉概要或区县..."
                className="w-full bg-transparent text-[14px] text-ink placeholder:text-ink-3 focus:outline-none"
              />
              <kbd className="whitespace-nowrap rounded-xs border border-line-strong bg-canvas px-1.5 py-0.5 text-[12px] font-num text-ink-2">
                ESC
              </kbd>
            </div>
            <Command.List className="max-h-[380px] overflow-y-auto p-2">
              <Command.Empty className="py-10 text-center text-[14px] text-ink-2">
                未检索到匹配的案件或快捷操作
              </Command.Empty>

              <Command.Group heading="案件直达" className="px-2 py-1 text-[12px] font-medium text-ink-2">
                {cases.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={`${item.caseNo} ${item.title} ${item.respondentName} ${item.district} ${item.category}`}
                    onSelect={() => {
                      setCmdOpen(false);
                      navigate(`/cases/${item.id}`);
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2.5 text-[14px] text-ink aria-selected:bg-brand-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code tabular-nums font-medium text-brand-600">
                          {item.caseNo}
                        </span>
                        <span className="text-[12px] text-ink-2">{item.district}</span>
                        <CaseStatusBadge status={item.status} />
                      </div>
                      <p className="mt-0.5 truncate text-[14px] text-ink">{item.title}</p>
                    </div>
                    <DeadlineChip
                      text={item.timeText}
                      urgency={item.urgency}
                      paused={item.clockPaused}
                    />
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="页面与角色" className="mt-2 px-2 py-1 text-[12px] font-medium text-ink-2">
                <Command.Item
                  value="案件中心 cases"
                  onSelect={() => {
                    setCmdOpen(false);
                    navigate('/cases');
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-[14px] text-ink aria-selected:bg-brand-50"
                >
                  <FileText className="h-4 w-4 text-ink-2" />
                  <span>前往案件中心</span>
                </Command.Item>
                <Command.Item
                  value="数据概览 dashboard 驾驶舱"
                  onSelect={() => {
                    setCmdOpen(false);
                    navigate('/dashboard');
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-[14px] text-ink aria-selected:bg-brand-50"
                >
                  <BarChart3 className="h-4 w-4 text-ink-2" />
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
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-[14px] text-ink aria-selected:bg-brand-50"
                  >
                    <UserCheck className="h-4 w-4 text-ink-2" />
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
