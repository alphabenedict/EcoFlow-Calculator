import React from 'react';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
}

export const Select: React.FC<SelectProps> = ({ label, id, options, ...props }) => {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium mb-1" style={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)' }}>
          {label}
        </label>
      )}
      <select
        id={id}
        {...props}
        style={{
          backgroundColor: 'var(--theme-bg-card)',
          borderColor: 'var(--theme-border-primary)',
          color: 'var(--theme-text-primary)',
          fontFamily: 'var(--font-primary)',
        }}
        className={`block w-full pl-3 pr-10 py-2 text-base 
                   border 
                   focus:outline-none focus:ring-1 focus:ring-[color:var(--theme-primary-blue)] focus:border-[color:var(--theme-primary-blue)] 
                   sm:text-sm rounded-md 
                   ${props.disabled ? 'opacity-70 cursor-not-allowed bg-[color:var(--theme-bg-card-secondary)]' : ''}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} style={{ backgroundColor: 'var(--theme-bg-card)', color: 'var(--theme-text-primary)' }}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};