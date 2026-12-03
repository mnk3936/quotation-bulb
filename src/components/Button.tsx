import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  borderRadius?: number;
  contentClassName?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent hover:bg-accent-hover text-accent-fg border border-accent/60 hover:border-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
  secondary:
    'bg-card hover:bg-raised text-primary border border-hairline hover:border-hairline-strong',
  ghost:
    'bg-transparent hover:bg-raised text-secondary hover:text-primary border border-transparent hover:border-hairline',
  danger:
    'bg-negative-soft hover:bg-negative-soft text-negative border border-negative-border',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 px-3 text-xs rounded-full gap-1',
  sm: 'h-8 px-3.5 text-xs rounded-full gap-2',
  md: 'h-9 px-4 text-sm rounded-full gap-2',
  lg: 'h-11 px-6 text-sm rounded-full gap-2',
  icon: 'w-9 h-9 rounded-full',
};

/** Standard button control used across the studio workspace. */
export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  borderRadius,
  contentClassName,
  className,
  type = 'button',
  style,
  children,
  ...rest
}) => {
  const mergedStyle =
    borderRadius !== undefined ? { borderRadius, ...style } : style;

  return (
    <button
      type={type}
      style={mergedStyle}
      className={[
        'inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 cursor-pointer transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        contentClassName ?? '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
};
