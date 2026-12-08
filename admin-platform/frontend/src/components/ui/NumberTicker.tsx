import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { cn } from '../../utils/cn';

interface NumberTickerProps {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
}

// Spec §7: <=800ms ease-out count-up on initial mount only, tabular-nums, respects reduced-motion
export function NumberTicker({
  value,
  suffix = '',
  duration = 0.72,
  className,
}: NumberTickerProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    if (mountedRef.current) {
      setDisplay(value);
      return;
    }
    mountedRef.current = true;
    const ctrl = animate(0, value, {
      duration: Math.min(duration, 0.8),
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
      onComplete: () => setDisplay(value),
    });
    return () => ctrl.stop();
  }, [value, duration, prefersReduced]);

  return (
    <span className={cn('font-num tabular-nums', className)}>
      {display.toLocaleString('zh-CN')}
      {suffix}
    </span>
  );
}
