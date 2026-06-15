import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  size?: 'normal' | 'small';
};

export function Button({
  children,
  variant = 'secondary',
  size = 'normal',
  className = '',
  ...props
}: ButtonProps) {
  const variantClass =
    variant === 'primary'
      ? 'bg-primaryButton text-white shadow-sm'
      : 'bg-secondaryButton text-primaryText';
  const sizeClass = size === 'small' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-[13px]';

  return (
    <button
      className={`inline-flex items-center justify-center rounded-xl font-medium transition hover:-translate-y-[1px] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
