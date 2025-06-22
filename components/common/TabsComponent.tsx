import React from 'react';
import { Tab } from '../../types';

interface TabsComponentProps {
  tabs: Tab[];
  activeTab: string;
  onTabClick: (tabId: string) => void;
  className?: string;
}

export const TabsComponent: React.FC<TabsComponentProps> = ({ tabs, activeTab, onTabClick, className }) => {
  return (
    <div className={`border-b ${className || ''}`} style={{ borderColor: 'var(--theme-border-primary)'}}>
      <nav className="-mb-px flex space-x-4 sm:space-x-8" aria-label="Tabs" style={{ fontFamily: 'var(--font-primary)' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabClick(tab.id)}
            className={`whitespace-nowrap pb-3 px-1 border-b-2 font-medium text-sm sm:text-base transition-colors duration-150 ease-in-out focus:outline-none
              ${
                activeTab === tab.id
                  ? 'border-[color:var(--theme-primary-blue)] text-[color:var(--theme-primary-blue)]'
                  : 'border-transparent text-[color:var(--theme-text-tertiary)] hover:text-[color:var(--theme-text-primary)] hover:border-[color:var(--theme-border-secondary)]'
              }
            `}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
};