
import React from 'react';
import { NAV_ITEMS } from '../constants';
import { Layers } from 'lucide-react';
import { Page, UserRole } from '../types';

interface SidebarProps {
  page: Page;
  setPage: (page: Page) => void;
  currentUserRole: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({ page, setPage, currentUserRole }) => {
  const visibleNavItems = NAV_ITEMS.filter(item => 
    !item.roles || item.roles.includes(currentUserRole)
  );
  
  return (
    <div className="w-64 bg-container border-s border-border-color flex flex-col">
      <div className="flex items-center justify-center h-16 border-b border-border-color">
        <Layers className="text-primary-400" size={28} />
        <h1 className="text-xl font-bold text-text-primary me-2">منظّم</h1>
      </div>
      <nav className="flex-1 px-4 py-4 overflow-y-auto">
        <ul>
          {visibleNavItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setPage(item.id)}
                className={`flex items-center w-full p-3 my-1 rounded-lg transition-colors duration-200 ${
                  page === item.id
                    ? 'bg-primary-700 text-white'
                    : 'text-text-secondary hover:bg-gray-700/50 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="me-3">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="p-4 border-t border-border-color">
        <div className="text-center text-xs text-text-secondary">
          &copy; {new Date().getFullYear()} EhabGM. كل الحقوق محفوظة.
        </div>
      </div>
    </div>
  );
};