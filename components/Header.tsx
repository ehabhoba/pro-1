import React from 'react';
import { Sun, Moon, Bell, Search, LogOut, User as UserIcon, Briefcase, Paintbrush, Shield, ArrowRight, Terminal } from 'lucide-react';
import { NAV_ITEMS } from '../constants';
import { Page, User, UserRole, Notification } from '../types';
import { ClientSelector } from './common/ClientSelector';
import { NotificationCenter } from './common/NotificationCenter';

interface HeaderProps {
  page: Page;
  setPage: (page: Page) => void;
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  users: User[];
  selectedClientId: string | null;
  onSelectClient: (clientId: string | null) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  clientViewId: string | null;
  detailedClientId: string | null;
  onReturnToAdmin: () => void;
  currentUserRole: UserRole;
  setCurrentUserRole: (role: UserRole) => void;
  dbNotifications: Notification[];
  isNotificationCenterOpen: boolean;
  setIsNotificationCenterOpen: (isOpen: boolean) => void;
  markNotificationsAsRead: (ids: string[]) => Promise<void>;
  onOpenCommandPalette: () => void;
}

const roleConfig = {
    admin: { label: 'مدير', icon: <Shield size={16} /> },
    marketer: { label: 'مسوق', icon: <Briefcase size={16} /> },
    designer: { label: 'مصمم', icon: <Paintbrush size={16} /> },
}

export const Header: React.FC<HeaderProps> = ({ page, setPage, isDarkMode, setIsDarkMode, users, selectedClientId, onSelectClient, searchTerm, setSearchTerm, clientViewId, detailedClientId, onReturnToAdmin, currentUserRole, setCurrentUserRole, dbNotifications, isNotificationCenterOpen, setIsNotificationCenterOpen, markNotificationsAsRead, onOpenCommandPalette }) => {
  
  const clientForPortal = clientViewId ? users.find(u => u.id === clientViewId) : null;
  const clientForDetailView = detailedClientId ? users.find(u => u.id === detailedClientId) : null;
  
  let pageTitle;
  if(clientForDetailView) {
      pageTitle = `ملف العميل: ${clientForDetailView.name}`;
  } else if (clientForPortal) {
      pageTitle = `بوابة العميل: ${clientForPortal.name}`;
  } else if (page === 'search-results') {
      pageTitle = 'نتائج البحث';
  } else {
      pageTitle = NAV_ITEMS.find(item => item.id === page)?.label || 'لوحة التحكم';
  }

  const unreadCount = dbNotifications.filter(n => !n.is_read).length;

  const handleMarkAllRead = () => {
      const unreadIds = dbNotifications.filter(n => !n.is_read).map(n => n.id);
      if (unreadIds.length > 0) {
          markNotificationsAsRead(unreadIds);
      }
  };

  const handleMarkOneRead = (id: string) => {
      markNotificationsAsRead([id]);
  };
  
  const handleSearchSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim() !== '') {
        setPage('search-results');
    }
  }


  if (clientViewId || detailedClientId) {
    const isDetailView = !!detailedClientId;
    return (
        <header className={`h-16 ${isDetailView ? 'bg-indigo-900/50 border-indigo-700' : 'bg-blue-900/50 border-blue-700'} border-b flex items-center justify-between px-6 flex-shrink-0`}>
          <h1 className="text-lg font-semibold text-white flex items-center gap-2">
            <UserIcon size={20} />
            {pageTitle}
          </h1>
          <button
            onClick={onReturnToAdmin}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
          >
            {isDetailView ? <ArrowRight size={16}/> : <LogOut size={16} />}
            {isDetailView ? 'العودة لإدارة العملاء' : 'العودة لوحة التحكم'}
          </button>
      </header>
    )
  }

  return (
    <header className="h-16 bg-container border-b border-border-color flex items-center justify-between px-6 flex-shrink-0">
      <h1 className="text-lg font-semibold text-text-primary">{pageTitle}</h1>
      <div className="flex items-center gap-2">
        <ClientSelector users={users} selectedClientId={selectedClientId} onSelectClient={onSelectClient} />
        
        <div className="flex items-center gap-2 p-1 bg-background rounded-lg border border-border-color">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary" size={18} />
              <input
                type="text"
                placeholder="بحث..."
                className="bg-transparent border-0 rounded-lg py-1.5 ps-10 pe-2 text-sm text-text-primary focus:outline-none focus:ring-0 w-48"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchSubmit}
              />
            </div>
            <button onClick={onOpenCommandPalette} className="p-1.5 text-text-secondary hover:text-text-primary border-s border-border-color ms-2 ps-2" title="لوحة الأوامر (Ctrl+K)">
                <Terminal size={18} />
            </button>
        </div>


        <div className="relative">
             <select
                value={currentUserRole}
                onChange={(e) => setCurrentUserRole(e.target.value as UserRole)}
                className="appearance-none bg-background border border-border-color rounded-lg py-2 ps-4 pe-10 text-sm font-semibold text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 w-36"
             >
                <option value="admin">مدير</option>
                <option value="marketer">مسوق</option>
                <option value="designer">مصمم</option>
             </select>
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none">
                {roleConfig[currentUserRole].icon}
            </div>
        </div>

        <button
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="p-2 rounded-full text-text-secondary hover:bg-gray-700/50 hover:text-white transition-colors"
        >
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <div className="relative">
            <button onClick={() => setIsNotificationCenterOpen(!isNotificationCenterOpen)} className="p-2 rounded-full text-text-secondary hover:bg-gray-700/50 hover:text-white transition-colors">
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
             {isNotificationCenterOpen && (
                <NotificationCenter 
                    notifications={dbNotifications}
                    onClose={() => setIsNotificationCenterOpen(false)}
                    onMarkAllRead={handleMarkAllRead}
                    onMarkOneRead={handleMarkOneRead}
                />
            )}
        </div>
        <div className="w-10 h-10 rounded-full bg-primary-500 flex items-center justify-center text-white font-bold">
          E
        </div>
      </div>
    </header>
  );
};
