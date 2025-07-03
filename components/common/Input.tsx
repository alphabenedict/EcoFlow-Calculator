import * as React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  helperText?: string; 
}

export const Input: React.FC<InputProps> = ({ label, id, icon, helperText, ...props }) => {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium mb-1.5 text-[color:var(--theme-text-secondary)] font-headline tracking-wide uppercase">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
                {icon}
            </div>
        )}
        <input
          id={id}
          {...props}
          aria-describedby={helperText ? `${id}-helper-text` : undefined}
          style={{
            backgroundColor: 'var(--theme-bg-input)',
            color: 'var(--theme-text-primary)',
          }}
          className={`form-input block w-full sm:text-sm 
                     py-1.5 px-2
                     border-b border-[color:var(--theme-border-input)]
                     focus:outline-none focus:border-[color:var(--theme-border-input-focus)]
                     transition-colors duration-200
                     ${icon ? 'pl-10' : ''} 
                     ${props.disabled ? 'opacity-70 cursor-not-allowed bg-gray-100' : ''} 
                     bg-transparent rounded-none`}
        />
      </div>
      {helperText && (
        <p className="mt-1 text-xs text-[color:var(--theme-text-tertiary)]" id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
};