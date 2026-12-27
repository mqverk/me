import type { ReactNode } from 'react';

interface LiquidGlassProps {
  children: ReactNode;
  className?: string;
  variant?: 'pill' | 'modal';
  as?: 'div' | 'header' | 'nav' | 'aside' | 'section';
  pressable?: boolean;
}

/**
 * Clean dark frosted glass surface for floating navigation bars and modals.
 */
export function LiquidGlass({
  children,
  className = '',
  variant = 'pill',
  as = 'div',
  pressable = false,
}: LiquidGlassProps) {
  const Tag = as;
  const surfaceClass = variant === 'modal' ? 'liquid-glass-modal' : 'liquid-glass-pill';

  return (
    <Tag
      className={`${surfaceClass} ${pressable ? 'lg-press active:scale-[0.98]' : ''} ${className}`}
    >
      <div className="relative z-10 w-full h-full">{children}</div>
    </Tag>
  );
}
