import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  helperText?: string; 
}

export const Input: React.FC<InputProps> = ({ label, id, icon, helperText, ...props }) => {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium mb-1" style={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)' }}>
          {label}
        </label>
      )}
      <div className="relative rounded-md shadow-sm">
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
            backgroundColor: 'var(--theme-bg-card)',
            borderColor: 'var(--theme-border-primary)',
            color: 'var(--theme-text-primary)',
            fontFamily: 'var(--font-primary)',
          }}
          className={`form-input block w-full sm:text-sm rounded-md 
                     focus:ring-1 focus:ring-[color:var(--theme-primary-blue)] focus:border-[color:var(--theme-primary-blue)]
                     ${icon ? 'pl-10' : ''} 
                     ${props.disabled ? 'opacity-70 cursor-not-allowed bg-[color:var(--theme-bg-card-secondary)]' : ''} 
                     py-2 px-3 border`}
        />
      </div>
      {helperText && (
        <p className="mt-1 text-xs" style={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)' }} id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
};