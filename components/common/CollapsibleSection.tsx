
import * as React from 'react';

interface CollapsibleSectionProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  titleClassName?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = React.memo(({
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
        className="w-full flex items-center p-4 text-left focus:outline-none"
        aria-expanded={isExpanded}
        aria-controls={`collapsible-content-${title.replace(/\s+/g, '-')}`}
      >
        <h2 className={`${titleClassName} text-[color:var(--theme-text-headline)] font-medium`}>
          {title}
        </h2>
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
});
