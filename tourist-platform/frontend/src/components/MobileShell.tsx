import type { ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../utils/cn';
import { DemoBanner } from './ui/DemoBanner';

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
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 300, damping: 32, restDelta: 0.001 });

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-[100dvh] awwwards-canvas">
      {/* Razor-thin 2px Obsidian Reading Progress Rail (AI for Devs / premotio craft) */}
      {!prefersReduced && (
        <motion.div
          style={{ scaleX }}
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-ink pointer-events-none"
        />
      )}

      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[480px] flex-col bg-surface sm:border-x sm:border-line">
        {/* NFR-08 演示标识 */}
        <DemoBanner compactText />

        {/* Frosted gallery sticky top header */}
        {(title || showBack || headerRight) && (
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between glass-topbar px-2">
            <div className="flex min-w-0 items-center gap-1">
              {showBack && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="返回上一页"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors duration-[150ms] hover:bg-subtle active:bg-line"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={1.8} />
                </button>
              )}
              {title && (
                <h1 className="truncate px-1 text-[17px] font-semibold leading-6 text-ink">
                  {title}
                </h1>
              )}
            </div>
            {headerRight && (
              <div className="flex shrink-0 items-center pr-2">{headerRight}</div>
            )}
          </header>
        )}

        {/* Main scrollable sheet body */}
        <motion.main
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.3, ease: [0.16, 1, 0.3, 1] }}
          className={cn('flex-1 px-5 pt-5 pb-8', className)}
        >
          {children}
        </motion.main>

        {/* Frosted sticky bottom CTA dock */}
        {bottomBar && (
          <div className="sticky bottom-0 z-20 glass-dock px-5 pt-3 pb-safe">
            {bottomBar}
          </div>
        )}
      </div>
    </div>
  );
}
