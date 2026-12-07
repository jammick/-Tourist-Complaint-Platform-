import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../utils/cn';

interface MobileShellProps {
  title?: string;
  showBack?: boolean;
  backTo?: string;
  headerRight?: ReactNode;
  bottomBar?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function MobileShell({
  title,
  showBack = false,
  backTo,
  headerRight,
  bottomBar,
  children,
  className,
}: MobileShellProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8F9FA]">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[440px] flex-col bg-[#FFFFFF] sm:border-x sm:border-[#DADCE0]">
        {/* Top 28px subtle demo bar */}
        <div
          role="status"
          className="flex h-7 shrink-0 items-center justify-center border-b border-[#E8EAED] bg-[#F8F9FA] px-3 text-[12px] leading-none text-[#5F6368]"
        >
          <span>演示环境 · 数据为模拟</span>
        </div>

        {/* Optional sticky top bar */}
        {(title || showBack || headerRight) && (
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[#E8EAED] bg-[#FFFFFF]/95 px-2 backdrop-blur-xs">
            <div className="flex min-w-0 items-center gap-1">
              {showBack && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="返回上一页"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#202124] transition-colors hover:bg-[#F1F3F4] active:bg-[#E8EAED]"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2} />
                </button>
              )}
              {title && (
                <h1 className="truncate px-1 text-[18px] font-medium leading-6 text-[#202124]">
                  {title}
                </h1>
              )}
            </div>
            {headerRight && (
              <div className="flex shrink-0 items-center pr-2">
                {headerRight}
              </div>
            )}
          </header>
        )}

        {/* Main scrollable sheet body */}
        <main className={cn('flex-1 px-4 py-5', bottomBar && 'pb-28', className)}>
          {children}
        </main>

        {/* Optional sticky bottom bar */}
        {bottomBar && (
          <div className="safe-bottom sticky bottom-0 z-20 border-t border-[#E8EAED] bg-[#FFFFFF]/96 px-4 pt-3 backdrop-blur-xs">
            {bottomBar}
          </div>
        )}
      </div>
    </div>
  );
}
