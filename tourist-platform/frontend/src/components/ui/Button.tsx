import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger-outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'btn-luminous-primary',
  secondary: 'btn-porcelain-secondary',
  ghost:
    'bg-transparent text-ink-2 border border-transparent hover:bg-subtle/90 hover:text-ink',
  'danger-outline':
    'bg-surface text-danger border border-danger-line shadow-xs hover:bg-danger-bg hover:border-danger',
};

// Tourist H5 enforces >= 44px tap targets on all interactive buttons
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-11 min-h-[44px] px-3.5 text-[14px] rounded-md gap-1.5',
  md: 'h-11 min-h-[44px] px-4 text-[15px] rounded-md gap-2',
  lg: 'h-12 min-h-[48px] px-5 text-[16px] rounded-lg gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap',
        'transition-[background,box-shadow,border-color,color,transform] duration-[150ms] ease-[cubic-bezier(0.2,0,0,1)]',
        'active:scale-[0.975] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center gap-1.5',
          loading && 'opacity-0',
        )}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </span>
      {loading && (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
