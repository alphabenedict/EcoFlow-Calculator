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
    <div className={` ${className || ''}`}>
      <div className="overflow-x-auto bg-gray-100 p-1 rounded-lg">
        <nav className="flex space-x-1" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabClick(tab.id)}
              className={`flex-1 whitespace-nowrap text-center py-2 px-4 font-medium text-sm transition-colors duration-200 ease-in-out focus:outline-none rounded-md
                ${
                  activeTab === tab.id
                    ? 'bg-[color:var(--theme-bg-card)] text-[color:var(--theme-primary-accent)] shadow-sm'
                    : 'text-[color:var(--theme-text-secondary)] hover:bg-gray-200'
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