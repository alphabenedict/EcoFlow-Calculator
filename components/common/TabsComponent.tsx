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
    <div className={`border-b border-[color:var(--theme-border-secondary)] ${className || ''}`}>
      <nav className="-mb-px flex space-x-6" aria-label="Tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabClick(tab.id)}
            className={`whitespace-nowrap pb-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ease-in-out focus:outline-none
              ${
                activeTab === tab.id
                  ? 'border-[color:var(--theme-primary-blue)] text-[color:var(--theme-primary-blue)]'
                  : 'border-transparent text-[color:var(--theme-text-secondary)] hover:text-[color:var(--theme-text-primary)]'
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