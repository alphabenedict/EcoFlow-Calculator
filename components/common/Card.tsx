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
        backgroundColor: 'var(--theme-bg-card)', 
        borderColor: 'var(--theme-border-secondary)',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)' 
      }} 
      className={`border rounded-lg p-5 sm:p-6 ${className || ''}`}
    >
      {title && (
        <h3 
          style={{ color: 'var(--theme-primary-blue)', borderColor: 'var(--theme-border-primary)' }}
          className={`text-lg font-semibold mb-4 pb-3 border-b ${titleClassName || ''}`}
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