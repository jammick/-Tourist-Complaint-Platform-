import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

export function PrimaryButton({
  loading = false,
  loadingText,
  disabled,
  className,
  children,
  ...rest
}: PrimaryButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type="button"
      disabled={isDisabled}
      className={cn(
        'relative inline-flex h-12 w-full items-center justify-center rounded-full bg-[#1A73E8] px-6 text-[16px] font-medium text-white transition-colors duration-150 hover:bg-[#1765CC] active:bg-[#1557B0] disabled:cursor-not-allowed disabled:bg-[#DADCE0] disabled:text-[#5F6368]',
        className,
      )}
      {...rest}
    >
      {/* Keep label footprint locked so spinner never causes layout shift */}
      <span
        className={cn(
          'inline-flex items-center justify-center gap-2',
          loading && 'invisible',
        )}
      >
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 inline-flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
          {loadingText && <span>{loadingText}</span>}
        </span>
      )}
    </button>
  );
}

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function SecondaryButton({
  className,
  children,
  ...rest
}: SecondaryButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-5 text-[15px] font-medium text-[#1A73E8] transition-colors duration-150 hover:bg-[#F8F9FA] active:bg-[#E8F0FE] disabled:cursor-not-allowed disabled:text-[#5F6368] disabled:opacity-60',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
