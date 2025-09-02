import * as React from 'react';

interface CollapsibleSectionProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  className?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ title, isExpanded, onToggle, children, className }) => {
  return (
    <div className={`border border-[color:var(--theme-border-primary)] rounded-xl bg-white shadow-sm ${className || ''}`}>
      <button
        onClick={onToggle}
        className="w-full flex justify-between items-center p-6 text-left focus:outline-none"
        aria-expanded={isExpanded}
      >
        <h3 className="text-lg font-semibold text-[color:var(--theme-text-headline)]">{title}</h3>
        <svg
          className={`w-5 h-5 transition-transform duration-300 text-[color:var(--theme-text-secondary)] ${isExpanded ? 'transform rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isExpanded && (
        <div className="p-6 pt-0">
          {children}
        </div>
      )}
    </div>
  );
};
