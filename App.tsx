

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from './services/supabaseClient';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import FocusDashboard from './components/Dashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { MarketerDashboard } from './components/MarketerDashboard';
import { DesignerDashboard } from './components/DesignerDashboard';
import { DatabaseExplorer } from './components/DatabaseExplorer';
import { CampaignManager } from './components/CampaignManager';
import { CrmManager } from './components/CrmManager';
import { TaskManager } from './components/TaskManager';
import { ServicesManager } from './components/ServicesManager';
import { OrdersManager } from './components/OrdersManager';
import { Settings } from './components/Settings';
import { Chatbot } from './components/Chatbot';
import { Notification as ToastNotification, NotificationData } from './components/common/Notification';
import { User, Campaign, Order, Task, BusinessProfile, Invoice, ProjectFile, ClientReview, InvoiceWithDetails, PaymentTransaction, Service, Ticket, ScheduledPost, UserRole, Page, Notification, InvoiceOrder, Portfolio, Report, UserActivity, AppData, FaqItem, Command, Communication } from './types';
import { Loader, Sun, Moon, User as UserIcon } from 'lucide-react';
import { InvoicesManager } from './components/InvoicesManager';
import { FileManager } from './components/FileManager';
import { Reports as ReportsDashboard } from './components/Reports';
import { SqlLab } from './components/SqlLab';
import { ClientDashboard } from './components/ClientDashboard';
import { TicketsManager } from './components/TicketsManager';
import { ScheduledPostsManager } from './components/ScheduledPostsManager';
import { TeamManager } from './components/TeamManager';
import { getStatus, getItemsForInvoice } from './utils/invoiceUtils';
import { PortfolioManager } from './components/PortfolioManager';
import { AdReportManager } from './components/AdReportManager';
import { ClientDetailView } from './components/ClientDetailView';
import GlobalSearch from './components/GlobalSearch';
import { CalendarPage } from './components/CalendarPage';
import { KnowledgeBaseManager } from './components/KnowledgeBaseManager';
import { PublicProfileManager } from './components/PublicProfileManager';
import { PublicProfileView } from './components/PublicProfileView';
import CommunicationsManager from './components/CommunicationsManager';
import AILab from './components/AILab';
import { AIAgents } from './components/AIAgents';
import WhatsappInbox from './components/WhatsappInbox';
import { NAV_ITEMS } from './constants';
import { CommandPalette } from './components/common/CommandPalette';


const App: React.FC = () => {
  const [page, setPage] = useState<Page>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [toastNotifications, setToastNotifications] = useState<NotificationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null); // For filtering lists
  const [detailedClientId, setDetailedClientId] = useState<string | null>(null); // For the 360 view
  const [clientViewId, setClientViewId] = useState<string | null>(null); // For client portal view
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>('admin');
  const hasInteracted = useRef(false);
  
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isPublicViewMode, setIsPublicViewMode] = useState(false);
  const [isCommandPaletteOpen, setCommandPaletteOpen] = useState(false);


  // Centralized data state
  const [appData, setAppData] = useState<AppData | null>(null);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const enableAudio = () => {
        hasInteracted.current = true;
    };
    window.addEventListener('click', enableAudio, { once: true });
    window.addEventListener('keydown', enableAudio, { once: true });
    return () => {
        window.removeEventListener('click', enableAudio);
        window.removeEventListener('keydown', enableAudio);
    };
  }, []);

  // Command Palette listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            setCommandPaletteOpen(open => !open);
        }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const playNotificationSound = (type: NotificationData['type']) => {
      if (!hasInteracted.current || !window.AudioContext) return;
      const audioContext = new (window.AudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      gainNode.gain.value = 0.1;
      switch (type) {
          case 'success': oscillator.frequency.value = 600; break;
          case 'error': oscillator.frequency.value = 200; break;
          case 'warning': oscillator.frequency.value = 400; break;
          default: oscillator.frequency.value = 500; break;
      }
      oscillator.type = 'sine';
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.15);
  };

  const addNotification = useCallback((notification: Omit<NotificationData, 'id'>) => {
    const newNotification = { ...notification, id: Date.now() };
    setToastNotifications(prev => [newNotification, ...prev].slice(0, 5));
    playNotificationSound(notification.type);
    setTimeout(() => {
        setToastNotifications(prev => prev.filter(n => n.id !== newNotification.id));
    }, 5000);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);

    const tablesToFetch = {
        users: supabase.from('users').select('*'),
        campaigns: supabase.from('campaigns').select('*'),
        orders: supabase.from('orders').select('*').order('created_at', { ascending: false }),
        tasks: supabase.from('tasks').select('*'),
        businessProfiles: supabase.from('business_profiles').select('*'),
        invoices: supabase.from('invoices').select('*'),
        payments: supabase.from('payment_transactions').select('*'),
        invoiceOrders: supabase.from('invoice_orders').select('*'),
        files: supabase.from('project_files').select('*'),
        reviews: supabase.from('client_reviews').select('*, services(service_name)'),
        services: supabase.from('services').select('*'),
        tickets: supabase.from('tickets').select('*'),
        scheduledPosts: supabase.from('scheduled_posts').select('*'),
        portfolio: supabase.from('portfolio').select('*, services(service_name)'),
        reports: supabase.from('reports').select('*'),
        userActivity: supabase.from('user_activity').select('*'),
        dbNotifications: supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
        faqItems: supabase.from('faq_items').select('*'),
        communications: supabase.from('communications').select('*'),
    };
    
    const results = await Promise.allSettled(Object.values(tablesToFetch));
    
    const data: {[key: string]: any} = {};
    let hasError = false;

    Object.keys(tablesToFetch).forEach((key, index) => {
        const result = results[index];
        if (result.status === 'fulfilled' && !result.value.error) {
            data[key] = result.value.data;
        } else {
            const errorMessage = result.status === 'rejected' ? result.reason.message : result.value.error?.message || 'Unknown error';
            console.error(`Error fetching ${key}:`, errorMessage);
            addNotification({ message: `فشل تحميل جدول: ${key}`, type: 'warning' });
            data[key] = []; // Provide an empty array as a fallback
            hasError = true;
        }
    });
      
    const invoicesWithDetails: InvoiceWithDetails[] = (data.invoices || []).map((invoice: Invoice) => {
        const relatedPayments = (data.payments || []).filter((p: PaymentTransaction) => p.invoice_id === invoice.id);
        const relatedOrderLinks = (data.invoiceOrders || []).filter((io: InvoiceOrder) => io.invoice_id === invoice.id).map((io: InvoiceOrder) => io.order_id);
        const relatedOrdersData = (data.orders || []).filter((o: Order) => relatedOrderLinks.includes(o.id));
        return { ...invoice, payments: relatedPayments, orders: relatedOrdersData };
    });

    setAppData({
        users: data.users, campaigns: data.campaigns, orders: data.orders,
        tasks: data.tasks, businessProfiles: data.businessProfiles, invoices: invoicesWithDetails,
        files: data.files, reviews: data.reviews, services: data.services,
        tickets: data.tickets, scheduledPosts: data.scheduledPosts, portfolio: data.portfolio,
        reports: data.reports, userActivity: data.userActivity, dbNotifications: data.dbNotifications,
        faqItems: data.faqItems, communications: data.communications,
    });
    
    if (hasError) {
        setError("تم تحميل بعض البيانات مع وجود أخطاء.");
    } else {
        setError(null);
    }
    
    setIsLoading(false);

  }, [addNotification]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onDataChange = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const createDbNotification = async (message: string) => {
    const adminUser = appData?.users.find(u => u.role === 'admin');
    if (!adminUser) return;
    const { error } = await supabase.from('notifications').insert({ user_id: adminUser.id, message, is_read: false });
    if (error) addNotification({ message: 'فشل إنشاء الإشعار الداخلي', type: 'error' });
    else onDataChange();
  };
  
  const markNotificationsAsRead = async (ids: string[]) => {
    if (ids.length === 0) return;
    const { error } = await supabase.from('notifications').update({ is_read: true }).in('id', ids);
    if (error) addNotification({ message: 'فشل تحديث الإشعارات', type: 'error' });
    else onDataChange();
  };

  const commands: Command[] = useMemo(() => [
    ...NAV_ITEMS.map(item => ({
        id: `go-to-${item.id}`,
        title: `الانتقال إلى: ${item.label}`,
        category: 'التنقل',
        icon: item.icon,
        action: () => setPage(item.id),
        keywords: item.label
    })),
    {
        id: 'toggle-dark-mode',
        title: isDarkMode ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن',
        category: 'الإجراءات',
        icon: isDarkMode ? <Sun size={18} /> : <Moon size={18} />,
        action: () => setIsDarkMode(!isDarkMode),
        keywords: 'dark light theme mode theme'
    }
  ], [isDarkMode]);
  
  const filteredAppData = useMemo(() => {
    if (!appData) return null;
    if (!selectedClientId) return appData;

    const clientOrders = appData.orders.filter(o => o.user_id === selectedClientId);
    const clientOrderIds = new Set(clientOrders.map(o => o.id));

    return {
        ...appData,
        orders: clientOrders,
        invoices: appData.invoices.filter(i => i.user_id === selectedClientId),
        tasks: appData.tasks.filter(t => t.order_id && clientOrderIds.has(t.order_id)),
        campaigns: appData.campaigns.filter(c => c.order_id && clientOrderIds.has(c.order_id)),
        files: appData.files.filter(f => f.order_id && clientOrderIds.has(f.order_id)),
        tickets: appData.tickets.filter(t => t.user_id === selectedClientId),
        businessProfiles: appData.businessProfiles.filter(b => b.user_id === selectedClientId),
        reviews: appData.reviews.filter(r => r.user_id === selectedClientId),
        reports: appData.reports.filter(r => r.order_id && clientOrderIds.has(r.order_id)),
        userActivity: appData.userActivity.filter(ua => ua.user_id === selectedClientId),
        communications: appData.communications.filter(c => c.order_id && clientOrderIds.has(c.order_id)),
        scheduledPosts: appData.scheduledPosts.filter(sp => sp.campaign_id && appData.campaigns.some(c => c.id === sp.campaign_id && c.order_id && clientOrderIds.has(c.order_id))),
    };
  }, [appData, selectedClientId]);


  const renderPage = () => {
    if (!filteredAppData) return null;

    if (isPublicViewMode) {
        return <PublicProfileView appData={appData!} onExit={() => setIsPublicViewMode(false)} addNotification={addNotification} createDbNotification={createDbNotification} />
    }

    if (page === 'client-dashboard') {
        const clientForPortal = appData?.users.find(u => u.id === clientViewId);
        if (clientForPortal) {
            const clientOrdersForPortal = appData.orders.filter(o => o.user_id === clientViewId);
            const clientOrderIdsForPortal = new Set(clientOrdersForPortal.map(o => o.id));
            return <ClientDashboard
                client={clientForPortal}
                orders={clientOrdersForPortal}
                invoices={appData.invoices.filter(i => i.user_id === clientViewId)}
                tasks={appData.tasks.filter(t => t.order_id && clientOrderIdsForPortal.has(t.order_id))}
                files={appData.files.filter(f => f.order_id && clientOrderIdsForPortal.has(f.order_id))}
                reviews={appData.reviews.filter(r => r.user_id === clientViewId)}
                services={appData.services}
                addNotification={addNotification}
                onDataChange={onDataChange}
                createDbNotification={createDbNotification}
            />;
        }
    }
    
    if (page === 'client-detail') {
        const clientForDetail = appData?.users.find(u => u.id === detailedClientId);
        if (clientForDetail) {
             const clientOrders = appData.orders.filter(o => o.user_id === detailedClientId);
             const clientOrderIds = new Set(clientOrders.map(o => o.id));
             
            return <ClientDetailView
                client={clientForDetail}
                users={appData.users}
                orders={clientOrders}
                invoices={appData.invoices.filter(i => i.user_id === detailedClientId)}
                tasks={appData.tasks.filter(t => t.order_id && clientOrderIds.has(t.order_id))}
                files={appData.files.filter(f => f.order_id && clientOrderIds.has(f.order_id))}
                reviews={appData.reviews.filter(r => r.user_id === detailedClientId)}
                businessProfiles={appData.businessProfiles.filter(b => b.user_id === detailedClientId)}
                userActivity={appData.userActivity.filter(ua => ua.user_id === detailedClientId)}
                tickets={appData.tickets.filter(t => t.user_id === detailedClientId)}
                services={appData.services}
                campaigns={appData.campaigns.filter(c => c.order_id && clientOrderIds.has(c.order_id))}
                scheduledPosts={appData.scheduledPosts.filter(sp => sp.campaign_id && appData.campaigns.some(c => c.id === sp.campaign_id && c.order_id && clientOrderIds.has(c.order_id)))}
                portfolio={appData.portfolio}
                reports={appData.reports.filter(r => r.order_id && clientOrderIds.has(r.order_id))}
                dbNotifications={appData.dbNotifications}
                faqItems={appData.faqItems}
                communications={appData.communications.filter(c => c.order_id && clientOrderIds.has(c.order_id))}
                addNotification={addNotification}
                onDataChange={onDataChange}
                onBack={() => setDetailedClientId(null)}
            />;
        }
    }

    const commonProps = {
        appData: filteredAppData,
        onDataChange: onDataChange,
        addNotification: addNotification,
        searchTerm: searchTerm,
    };

    switch (page) {
        case 'dashboard': return <FocusDashboard {...commonProps} setPage={setPage} currentUserRole={currentUserRole} />;
        case 'analytics':
            if (currentUserRole === 'admin') return <AdminDashboard appData={filteredAppData} />;
            if (currentUserRole === 'marketer') return <MarketerDashboard appData={filteredAppData} />;
            if (currentUserRole === 'designer') return <DesignerDashboard appData={filteredAppData} />;
            return <AdminDashboard appData={filteredAppData} />;
        case 'crm': return <CrmManager {...commonProps} setClientViewId={setClientViewId} setDetailedClientId={setDetailedClientId} />;
        case 'orders': return <OrdersManager {...commonProps} createDbNotification={createDbNotification} />;
        case 'tasks': return <TaskManager {...commonProps} />;
        case 'invoices': return <InvoicesManager {...commonProps} />;
        case 'campaigns': return <CampaignManager {...commonProps} />;
        case 'files': return <FileManager {...commonProps} />;
        case 'reports': return <ReportsDashboard appData={filteredAppData} />;
        case 'services': return <ServicesManager {...commonProps} />;
        case 'database': return <DatabaseExplorer onDataChange={onDataChange} addNotification={addNotification} />;
        case 'sql-lab': return <SqlLab addNotification={addNotification} />;
        case 'settings': return <Settings addNotification={addNotification} />;
        case 'tickets': return <TicketsManager {...commonProps} />;
        case 'scheduled-posts': return <ScheduledPostsManager {...commonProps} />;
        case 'calendar': return <CalendarPage appData={filteredAppData} />;
        case 'team': return <TeamManager {...commonProps} />;
        case 'portfolio': return <PortfolioManager {...commonProps} />;
        case 'ai-reports': return <AdReportManager {...commonProps} />;
        case 'knowledge-base': return <KnowledgeBaseManager {...commonProps} />;
        case 'public-profile': return <PublicProfileManager appData={appData!} addNotification={addNotification} setPublicView={setIsPublicViewMode} />;
        case 'communications': return <CommunicationsManager {...commonProps} currentUserRole={currentUserRole} />;
        case 'ai-lab': return <AILab addNotification={addNotification} />;
        case 'ai-agents': return <AIAgents {...commonProps} onDataChange={onDataChange} />;
        case 'whatsapp-inbox': return <WhatsappInbox {...commonProps} />;
        case 'search-results': return <GlobalSearch searchTerm={searchTerm} appData={appData!} setPage={setPage} setSearchTerm={setSearchTerm} setDetailedClientId={setDetailedClientId} />;
        default: return <FocusDashboard {...commonProps} setPage={setPage} currentUserRole={currentUserRole} />;
    }
  };

  const handleReturnToAdmin = () => {
    if (clientViewId) setClientViewId(null);
    if (detailedClientId) setDetailedClientId(null);
    if (page === 'client-dashboard' || page === 'client-detail') {
        setPage('crm');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-primary-500">
          <Loader size={48} className="animate-spin" />
        </div>
      </div>
    );
  }

  if (error && !appData) {
      return (
           <div className="flex items-center justify-center h-screen bg-background text-red-400">
              <p>خطأ فادح في تحميل البيانات الأساسية: {error}</p>
          </div>
      )
  }

  return (
    <div className="flex h-screen bg-grid-pattern">
      {!isPublicViewMode && (!clientViewId && !detailedClientId) && <Sidebar page={page} setPage={setPage} currentUserRole={currentUserRole} />}
      <div className="flex flex-col flex-1 overflow-hidden">
        {!isPublicViewMode && (
          <Header
            page={page}
            setPage={setPage}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            users={appData?.users || []}
            selectedClientId={selectedClientId}
            onSelectClient={setSelectedClientId}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            clientViewId={clientViewId}
            detailedClientId={detailedClientId}
            onReturnToAdmin={handleReturnToAdmin}
            currentUserRole={currentUserRole}
            setCurrentUserRole={setCurrentUserRole}
            dbNotifications={appData?.dbNotifications || []}
            isNotificationCenterOpen={isNotificationCenterOpen}
            setIsNotificationCenterOpen={setIsNotificationCenterOpen}
            markNotificationsAsRead={markNotificationsAsRead}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          />
        )}
        <main className={`flex-1 overflow-y-auto ${!isPublicViewMode ? 'p-6' : ''} bg-background`}>
          {renderPage()}
        </main>
      </div>

      <div className="fixed bottom-4 left-4 z-50 flex flex-col items-center gap-4">
        {toastNotifications.map(n => <ToastNotification key={n.id} {...n} />)}
      </div>
      
      {!isPublicViewMode && !clientViewId && !detailedClientId && appData && (
        <Chatbot
          addNotification={addNotification}
          onCommandExecute={onDataChange}
          data={appData}
          playNotificationSound={playNotificationSound}
        />
      )}
      
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        commands={commands}
      />
    </div>
  );
};

export default App;