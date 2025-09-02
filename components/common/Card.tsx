import * as React from 'react';

interface CardProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
}

export const Card: React.FC<CardProps> = React.memo(({ title, description, children, className, titleClassName }) => {
  return (
    <div className={`bg-white border border-[color:var(--theme-border-primary)] rounded-xl shadow-sm ${className || ''}`}>
      {(title || description) && (
        <div className="p-6 border-b border-[color:var(--theme-border-primary)]">
          {title && (
            <h3 className={`text-lg font-semibold text-[color:var(--theme-text-headline)] ${titleClassName || ''}`}>
              {title}
            </h3>
          )}
          {description && (
            <p className="mt-1 text-sm text-[color:var(--theme-text-secondary)]">
              {description}
            </p>
          )}
        </div>
      )}
      <div className="p-6 text-sm text-[color:var(--theme-text-primary)]">
        {children}
      </div>
    </div>
  );
});