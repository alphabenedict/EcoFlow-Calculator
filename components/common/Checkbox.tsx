import React from 'react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  labelClassName?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({ label, id, helperText, labelClassName, ...props }) => {
  return (
    <div className="w-full">
      <label htmlFor={id} className={`flex items-center ${labelClassName || ''}`} style={{ color: 'var(--theme-text-secondary)', fontFamily: 'var(--font-primary)' }}>
        <input
          id={id}
          type="checkbox"
          {...props}
          className="form-checkbox h-4 w-4 rounded mr-2 focus:ring-1 focus:ring-offset-0 focus:ring-[color:var(--theme-primary-blue)]"
          style={{ 
            borderColor: 'var(--theme-border-primary)', 
            color: 'var(--theme-primary-blue)',
            backgroundColor: props.checked ? 'var(--theme-primary-blue)' : 'var(--theme-bg-card)',
          }}
        />
        <span className="text-sm">{label}</span>
      </label>
      {helperText && (
        <p className="mt-1 ml-6 text-xs" style={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)' }} id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
};
