import * as React from 'react';
import { Tab } from '../../types';

interface TabsComponentProps {
  tabs: Tab[];
  activeTab: string;
  onTabClick: (tabId: string) => void;
  className?: string;
}

export const TabsComponent: React.FC<TabsComponentProps> = React.memo(({ tabs, activeTab, onTabClick, className }) => {
  return (
    <div className={`border-b border-[color:var(--theme-border-primary)] ${className || ''}`}>
      <div className="overflow-x-auto">
        <nav className="-mb-px flex space-x-6 justify-start sm:justify-center" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabClick(tab.id)}
              className={`whitespace-nowrap pb-3 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ease-in-out focus:outline-none
                ${
                  activeTab === tab.id
                    ? 'border-[color:var(--theme-primary-accent)] text-[color:var(--theme-primary-accent)]'
                    : 'border-transparent text-[color:var(--theme-text-secondary)] hover:text-[color:var(--theme-text-primary)] hover:border-gray-300'
                }
              `}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
});
