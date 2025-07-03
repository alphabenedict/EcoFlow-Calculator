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
  titleClassName = 'text-2xl',
}) => {
  const contentRef = React.useRef<HTMLDivElement>(null);

  return (
    <div className="border-b border-b-[color:var(--theme-border-primary)] mb-4">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex justify-between items-center py-2 text-left focus:outline-none"
        aria-expanded={isExpanded}
        aria-controls={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <h2 className={`${titleClassName} text-[color:var(--theme-text-headline)] font-bold`} style={{ fontFamily: 'var(--font-headline)'}}>
          {title}
        </h2>
        <span className="text-xl font-serif font-bold text-[color:var(--theme-text-tertiary)]">
            {isExpanded ? '−' : '+'}
        </span>
      </button>
      <div
        ref={contentRef}
        style={{ maxHeight: isExpanded ? contentRef.current?.scrollHeight : 0 }}
        className={`collapsible-content-wrapper ${isExpanded ? 'expanded' : ''}`}
        id={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <div className="pt-4 pb-6">
            {children}
        </div>
      </div>
    </div>
  );
};