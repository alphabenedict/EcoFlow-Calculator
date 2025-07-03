import * as React from 'react';
import { Tab } from '../../types';

interface TabsComponentProps {
  tabs: Tab[];
  activeTab: string;
  onTabClick: (tabId: string) => void;
  className?: string;
}

export const TabsComponent: React.FC<TabsComponentProps> = ({ tabs, activeTab, onTabClick, className }) => {
  return (
    <div className={`border-b border-[color:var(--theme-text-primary)] ${className || ''}`}>
      <nav className="-mb-px flex space-x-8 justify-center" aria-label="Tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabClick(tab.id)}
            className={`whitespace-nowrap pb-2 px-1 border-b-2 font-medium text-lg transition-colors duration-200 ease-in-out focus:outline-none
              ${
                activeTab === tab.id
                  ? 'border-[color:var(--theme-text-headline)] text-[color:var(--theme-text-headline)]'
                  : 'border-transparent text-[color:var(--theme-text-secondary)] hover:border-[color:var(--theme-text-tertiary)]'
              }
            `}
            style={{ fontFamily: 'var(--font-headline)' }}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
};