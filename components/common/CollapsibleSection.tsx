import * as React from 'react';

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
  titleClassName = 'text-lg',
}) => {
  const contentRef = React.useRef<HTMLDivElement>(null);

  return (
    <div className="border-b border-b-[color:var(--theme-border-primary)] mb-4 bg-white rounded-lg shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex justify-between items-center p-4 text-left focus:outline-none"
        aria-expanded={isExpanded}
        aria-controls={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <h2 className={`${titleClassName} text-[color:var(--theme-text-headline)] font-medium`}>
          {title}
        </h2>
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 text-[color:var(--theme-text-secondary)] transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        ref={contentRef}
        style={{ maxHeight: isExpanded ? contentRef.current?.scrollHeight : 0 }}
        className={`collapsible-content-wrapper ${isExpanded ? 'expanded' : ''}`}
        id={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <div className="pt-2 pb-6 px-4">
            {children}
        </div>
      </div>
    </div>
  );
};