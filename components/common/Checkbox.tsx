import * as React from 'react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  labelClassName?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({ label, id, helperText, labelClassName, ...props }) => {
  return (
    <div className="w-full">
      <label htmlFor={id} className={`flex items-center ${labelClassName || ''}`} style={{ color: 'var(--theme-text-primary)', fontFamily: 'var(--font-body)' }}>
        <input
          id={id}
          type="checkbox"
          {...props}
          className="form-checkbox h-4 w-4 rounded-sm mr-2 focus:ring-1 focus:ring-offset-0 focus:ring-[color:var(--theme-text-headline)]"
          style={{ 
            borderColor: 'var(--theme-border-input)', 
            color: 'var(--theme-text-headline)',
            backgroundColor: props.checked ? 'var(--theme-text-headline)' : 'var(--theme-bg-card)',
          }}
        />
        <span className="text-sm">{label}</span>
      </label>
      {helperText && (
        <p className="mt-1 ml-6 text-xs" style={{ color: 'var(--theme-text-tertiary)'}} id={`${id}-helper-text`}>
          {helperText}
        </p>
      )}
    </div>
  );
};