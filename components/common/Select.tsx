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
        className={`block w-full pl-3 pr-10 py-2 text-base 
                   border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm
                   focus:outline-none focus:ring-2 focus:ring-[color:var(--theme-border-input-focus)] focus:border-transparent
                   transition-colors duration-200
                   sm:text-sm
                   ${props.disabled ? 'opacity-70 cursor-not-allowed bg-gray-50' : 'bg-white'}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {helperText && (
        <p className="mt-1.5 text-xs text-[color:var(--theme-text-secondary)]" id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
});