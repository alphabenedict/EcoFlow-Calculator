import * as React from 'react';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  helperText?: string;
}

export const Select: React.FC<SelectProps> = ({ label, id, options, helperText, ...props }) => {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium mb-1.5 text-[color:var(--theme-text-secondary)] font-headline tracking-wide uppercase">
          {label}
        </label>
      )}
      <select
        id={id}
        {...props}
        aria-describedby={helperText ? `${id}-helper-text` : undefined}
        style={{
          backgroundColor: 'var(--theme-bg-input)',
          color: 'var(--theme-text-primary)',
        }}
        className={`block w-full pl-2 pr-10 py-1.5 text-base 
                   border-b border-[color:var(--theme-border-input)]
                   focus:outline-none focus:border-[color:var(--theme-border-input-focus)]
                   transition-colors duration-200
                   sm:text-sm bg-transparent rounded-none appearance-none
                   ${props.disabled ? 'opacity-70 cursor-not-allowed bg-gray-100' : ''}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} style={{ backgroundColor: 'var(--theme-bg-card)', color: 'var(--theme-text-primary)' }}>
            {option.label}
          </option>
        ))}
      </select>
      {helperText && (
        <p className="mt-1 text-xs text-[color:var(--theme-text-tertiary)]" id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
};