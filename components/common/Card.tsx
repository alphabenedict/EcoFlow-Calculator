import * as React from 'react';

interface CardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
}

export const Card: React.FC<CardProps> = React.memo(({ title, children, className, titleClassName }) => {
  return (
    <div 
      style={{ borderColor: 'var(--theme-border-primary)', backgroundColor: 'var(--theme-bg-card)' }} 
      className={`border rounded-lg shadow-sm p-4 sm:p-6 ${className || ''}`}
    >
      {title && (
        <h3 
          style={{ color: 'var(--theme-text-headline)' }}
          className={`text-lg font-medium mb-4 ${titleClassName || ''}`}
        >
          {title}
        </h3>
      )}
      <div style={{ color: 'var(--theme-text-secondary)'}} className="text-sm">
        {children}
      </div>
    </div>
  );
});
