import * as React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  helperText?: string; 
}

export const Input: React.FC<InputProps> = React.memo(({ label, id, icon, helperText, ...props }) => {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium mb-1.5 text-[color:var(--theme-text-secondary)]">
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
                     py-2 px-3
                     border border-[color:var(--theme-border-input)] rounded-md shadow-sm
                     focus:outline-none focus:ring-1 focus:ring-[color:var(--theme-primary-accent)] focus:border-[color:var(--theme-primary-accent)]
                     transition-colors duration-200
                     ${icon ? 'pl-10' : ''} 
                     ${props.disabled ? 'opacity-70 cursor-not-allowed bg-[color:var(--theme-bg-card-secondary)]' : ''}`}
        />
      </div>
      {helperText && (
        <p className="mt-1 text-xs text-[color:var(--theme-text-tertiary)]" id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
});
