import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '../utils';

export type ButtonProps = {
  theme?: 'light' | 'dark';
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  icon?: ReactNode;
} & ComponentPropsWithoutRef<'button'>;

export function Button({ theme, variant = 'primary', className, disabled, children, icon, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'py-2 px-4 rounded-lg shadow-md transition-all flex items-center justify-center gap-2',
        {
          // Primary variant
          'bg-blue-500 hover:bg-blue-600 text-white hover:scale-105':
            variant === 'primary' && !disabled && theme !== 'dark',
          'bg-blue-600 hover:bg-blue-700 text-white hover:scale-105':
            variant === 'primary' && !disabled && theme === 'dark',
          'bg-gray-400 text-gray-600 cursor-not-allowed': variant === 'primary' && disabled,

          // Secondary variant
          'bg-gray-200 hover:bg-gray-300 text-gray-800 border border-gray-300 hover:scale-105':
            variant === 'secondary' && !disabled,
          'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200':
            variant === 'secondary' && disabled,

          // Danger variant
          'bg-red-500 hover:bg-red-600 text-white hover:scale-105':
            variant === 'danger' && !disabled,
          'bg-red-300 text-red-100 cursor-not-allowed': variant === 'danger' && disabled,
        },
        className,
      )}
      disabled={disabled}
      {...props}>
      {icon}
      {children}
    </button>
  );
}
