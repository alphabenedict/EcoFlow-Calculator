import React from 'react';

interface CardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
}

export const Card: React.FC<CardProps> = ({ title, children, className, titleClassName }) => {
  return (
    <div 
      style={{ 
        backgroundColor: 'var(--theme-bg-card-secondary)', 
        borderColor: 'var(--theme-border-primary)',
      }} 
      className={`border rounded-lg p-4 sm:p-5 ${className || ''}`}
    >
      {title && (
        <h3 
          style={{ color: 'var(--theme-text-primary)' }}
          className={`text-md font-semibold mb-3 ${titleClassName || ''}`}
        >
          {title}
        </h3>
      )}
      <div style={{ color: 'var(--theme-text-secondary)'}}>
        {children}
      </div>
    </div>
  );
};