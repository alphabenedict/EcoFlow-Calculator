import * as React from 'react';

interface CardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
}

export const Card: React.FC<CardProps> = ({ title, children, className, titleClassName }) => {
  return (
    <div 
      style={{ borderColor: 'var(--theme-border-secondary)'}} 
      className={`border p-4 sm:p-5 ${className || ''}`}
    >
      {title && (
        <h3 
          style={{ color: 'var(--theme-text-headline)', fontFamily: 'var(--font-headline)' }}
          className={`text-lg font-bold mb-3 border-b border-b-[color:var(--theme-border-primary)] pb-2 ${titleClassName || ''}`}
        >
          {title}
        </h3>
      )}
      <div style={{ color: 'var(--theme-text-secondary)'}} className="text-sm">
        {children}
      </div>
    </div>
  );
};