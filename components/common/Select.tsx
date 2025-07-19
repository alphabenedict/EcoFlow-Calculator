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

export const Select: React.FC<SelectProps> = React.memo(({ label, id, options, helperText, ...props }) => {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium mb-1.5 text-[color:var(--theme-text-secondary)]">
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
        className={`block w-full pl-3 pr-10 py-2 text-base 
                   border border-[color:var(--theme-border-input)] rounded-md shadow-sm
                   focus:outline-none focus:ring-1 focus:ring-[color:var(--theme-primary-accent)] focus:border-[color:var(--theme-primary-accent)]
                   transition-colors duration-200
                   sm:text-sm
                   ${props.disabled ? 'opacity-70 cursor-not-allowed bg-[color:var(--theme-bg-card-secondary)]' : ''}`}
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
});
