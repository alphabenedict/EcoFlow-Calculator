import React, { useRef } from 'react';

interface CollapsibleSectionProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  titleClassName?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  isExpanded,
  onToggle,
  children,
  titleClassName = 'text-xl font-semibold', 
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  return (
    <div className="border-b border-[color:var(--theme-border-secondary)]">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex justify-between items-center py-3 text-left focus:outline-none transition-colors duration-200 ease-in-out"
        aria-expanded={isExpanded}
        aria-controls={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <h2 className={`${titleClassName} text-[color:var(--theme-text-primary)]`}>
          {title}
        </h2>
        <svg
          className={`w-5 h-5 transform transition-transform duration-300 ease-in-out ${
            isExpanded ? 'rotate-90' : 'rotate-0'
          }`}
          style={{ color: 'var(--theme-text-tertiary)' }}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
        </svg>
      </button>
      <div
        ref={contentRef}
        style={{ maxHeight: isExpanded ? contentRef.current?.scrollHeight : 0 }}
        className={`collapsible-content-wrapper ${isExpanded ? 'expanded' : ''}`}
        id={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <div className="pt-2 pb-8">
            {children}
        </div>
      </div>
    </div>
  );
};