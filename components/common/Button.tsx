import * as React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'link';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className,
  ...props
}) => {
  const baseStyles = "font-medium focus:outline-none transition-all ease-in-out duration-200 flex items-center justify-center font-headline tracking-wider uppercase";

  const variantStyles = {
    primary: `
      bg-[color:var(--theme-text-headline)] text-[color:var(--theme-text-on-primary)] border-2 border-transparent
      hover:bg-[color:var(--theme-text-secondary)]
      focus:underline focus:underline-offset-2
    `,
    secondary: `
      bg-transparent text-[color:var(--theme-text-primary)] border-2 border-[color:var(--theme-text-primary)]
      hover:bg-[color:var(--theme-text-primary)] hover:text-[color:var(--theme-text-on-primary)]
      focus:underline focus:underline-offset-2
    `,
    danger: `
      bg-transparent text-[color:var(--theme-danger)] border-2 border-[color:var(--theme-danger)]
      hover:bg-[color:var(--theme-danger)] hover:text-[color:var(--theme-text-on-primary)]
      focus:underline focus:underline-offset-2
    `,
    link: `
      bg-transparent text-[color:var(--theme-text-secondary)] border-none
      hover:text-[color:var(--theme-text-headline)] hover:underline
      focus:underline focus:underline-offset-2
    `,
  };

  const sizeStyles = {
    sm: 'px-3 py-1 text-xs',
    md: 'px-4 py-1.5 text-sm',
    lg: 'px-6 py-2 text-base',
  };

  const disabledStyles = "opacity-50 cursor-not-allowed";

  return (
    <button
      type="button"
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${isLoading || props.disabled ? disabledStyles : ''} ${className || ''}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {children}
    </button>
  );
};