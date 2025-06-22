import React, { useRef, useEffect, useState } from 'react';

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
  titleClassName = 'text-lg font-semibold', 
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState('0px');

  useEffect(() => {
    if (contentRef.current) {
      setMaxHeight(isExpanded ? `${contentRef.current.scrollHeight}px` : '0px');
    }
  }, [isExpanded, children]); // Re-calculate on children change too

  return (
    <div style={{ backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}} className="border shadow-sm rounded-lg">
      <button
        type="button"
        onClick={onToggle}
        style={{ 
          color: isExpanded ? 'var(--theme-primary-blue)' : 'var(--theme-text-primary)',
          // backgroundColor: isExpanded ? 'var(--theme-bg-card-secondary)' : 'transparent', // Optional: subtle bg change
        }}
        className={`w-full flex justify-between items-center p-4 text-left focus:outline-none transition-colors duration-200 ease-in-out 
          hover:bg-[color:var(--theme-bg-card-secondary)] 
          rounded-t-lg ${isExpanded ? '' : 'rounded-b-lg'}`}
        aria-expanded={isExpanded}
        aria-controls={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <h3 className={`${titleClassName}`} style={{ fontFamily: 'var(--font-primary)' }}>
          {title}
        </h3>
        <svg
          className={`w-5 h-5 transform transition-transform duration-300 ease-in-out ${
            isExpanded ? 'rotate-180' : 'rotate-0'
          }`}
          style={{ color: isExpanded ? 'var(--theme-primary-blue)' : 'var(--theme-text-tertiary)' }}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>
      <div
        ref={contentRef}
        id={`collapsible-content-${title.replace(/\s+/g, '-')}`}
        style={{ maxHeight: maxHeight }}
        className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      >
        <div className="p-4 border-t" style={{ borderColor: 'var(--theme-border-secondary)'}}>
            {children}
        </div>
      </div>
    </div>
  );
};