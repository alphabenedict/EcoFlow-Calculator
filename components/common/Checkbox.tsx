import * as React from 'react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  labelClassName?: string;
}

export const Checkbox: React.FC<CheckboxProps> = React.memo(({ label, id, helperText, labelClassName, ...props }) => {
  return (
    <div className="w-full">
        <div className="flex items-center justify-between">
            <div className="flex-grow mr-4">
                <label htmlFor={id} className={`text-sm font-medium text-[color:var(--theme-text-primary)] cursor-pointer ${labelClassName || ''}`}>
                    {label}
                </label>
                {helperText && (
                    <p className="mt-1 text-xs text-[color:var(--theme-text-secondary)]" id={`${id}-helper-text`}>
                        {helperText}
                    </p>
                )}
            </div>
            <label className="toggle-switch">
                <input
                    id={id}
                    type="checkbox"
                    aria-describedby={helperText ? `${id}-helper-text` : undefined}
                    {...props}
                />
                <span className="toggle-slider"></span>
            </label>
        </div>
    </div>
  );
});