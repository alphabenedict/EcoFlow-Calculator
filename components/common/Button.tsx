import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'info';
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
  const baseStyles = "font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ease-in-out duration-150 flex items-center justify-center border";

  const variantStyles = {
    primary: `
      bg-[color:var(--theme-primary-blue)] text-[color:var(--theme-text-on-primary)] border-[color:var(--theme-primary-blue)]
      hover:bg-[color:var(--theme-secondary-blue)] hover:border-[color:var(--theme-secondary-blue)]
      focus:ring-[color:var(--theme-primary-blue)] focus:ring-offset-[color:var(--theme-bg-main)]
    `,
    secondary: `
      bg-[color:var(--theme-bg-card)] text-[color:var(--theme-primary-blue)] border-[color:var(--theme-border-primary)]
      hover:bg-[color:var(--theme-bg-card-secondary)] hover:border-[color:var(--theme-secondary-blue)] hover:text-[color:var(--theme-secondary-blue)]
      focus:ring-[color:var(--theme-secondary-blue)] focus:ring-offset-[color:var(--theme-bg-main)]
    `,
    danger: `
      bg-[color:var(--theme-danger)] text-[color:var(--theme-text-on-primary)] border-[color:var(--theme-danger)]
      hover:bg-[#C82333] hover:border-[#B21F2D]
      focus:ring-[color:var(--theme-danger)] focus:ring-offset-[color:var(--theme-bg-main)]
    `,
    info: `
      bg-[color:var(--theme-info)] text-[color:var(--theme-text-on-primary)] border-[color:var(--theme-info)]
      hover:bg-[#0BAACE] hover:border-[#0A9CBF]
      focus:ring-[color:var(--theme-info)] focus:ring-offset-[color:var(--theme-bg-main)]
    `,
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  const disabledStyles = "opacity-60 cursor-not-allowed";

  return (
    <button
      type="button"
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${isLoading || props.disabled ? disabledStyles : ''} ${className || ''}`}
      style={{ fontFamily: 'var(--font-primary)' }}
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