import React, { useMemo } from 'react';
import { AppData, Page } from '../types';
import { Card } from './common/Card';
import { Search, User, ShoppingCart, FileText, CheckSquare, Target, File as FileIcon } from 'lucide-react';

interface GlobalSearchProps {
    searchTerm: string;
    appData: AppData;
    setPage: (page: Page) => void;
    setSearchTerm: (term: string) => void;
    setDetailedClientId: (id: string | null) => void;
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({ searchTerm, appData, setPage, setSearchTerm, setDetailedClientId }) => {

    const searchResults = useMemo(() => {
        if (!searchTerm.trim()) return null;
        const lowerCaseSearch = searchTerm.toLowerCase();

        const clients = appData.users.filter(u =>
            u.role === 'client' && (
                u.name?.toLowerCase().includes(lowerCaseSearch) ||
                u.email?.toLowerCase().includes(lowerCaseSearch) ||
                u.phone_number?.includes(lowerCaseSearch)
            )
        );

        const orders = appData.orders.filter(o =>
            o.id.toLowerCase().includes(lowerCaseSearch) ||
            appData.services.find(s => s.id === o.service_id)?.service_name.toLowerCase().includes(lowerCaseSearch) ||
            appData.users.find(u => u.id === o.user_id)?.name?.toLowerCase().includes(lowerCaseSearch)
        );

        const invoices = appData.invoices.filter(i =>
            i.id.toLowerCase().includes(lowerCaseSearch) ||
            appData.users.find(u => u.id === i.user_id)?.name?.toLowerCase().includes(lowerCaseSearch)
        );

        const tasks = appData.tasks.filter(t =>
            t.task_name.toLowerCase().includes(lowerCaseSearch) ||
            t.task_description?.toLowerCase().includes(lowerCaseSearch)
        );
        
        const campaigns = appData.campaigns.filter(c =>
             c.platform.toLowerCase().includes(lowerCaseSearch) ||
             c.goals?.toLowerCase().includes(lowerCaseSearch)
        );

        const files = appData.files.filter(f =>
             f.file_name?.toLowerCase().includes(lowerCaseSearch) ||
             f.description?.toLowerCase().includes(lowerCaseSearch)
        );

        return { clients, orders, invoices, tasks, campaigns, files };
    }, [searchTerm, appData]);
    
    const totalResults = useMemo(() => {
        if (!searchResults) return 0;
        return Object.values(searchResults).reduce((sum, resultsArray) => sum + resultsArray.length, 0);
    }, [searchResults]);
    
    const handleResultClick = (page: Page, search: string) => {
        setSearchTerm(search);
        setPage(page);
    };
    
    const handleClientClick = (clientId: string) => {
        setDetailedClientId(clientId);
    };

    const ResultCategory = ({ title, count, icon, children }: { title: string, count: number, icon: React.ReactNode, children: React.ReactNode }) => {
        if (count === 0) return null;
        return (
            <Card>
                <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">
                    {icon} {title} <span className="text-xs bg-container px-2 py-0.5 rounded-full">{count}</span>
                </h3>
                <div className="space-y-2">{children}</div>
            </Card>
        );
    };

    const ResultItem = ({ onClick, children }: { onClick: () => void, children: React.ReactNode }) => (
        <div onClick={onClick} className="p-3 bg-background rounded-lg border border-border-color hover:bg-border-color cursor-pointer transition-colors">
            {children}
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <Search className="text-primary-400" size={24}/>
                <h2 className="text-xl font-bold text-text-primary">نتائج البحث عن: <span className="text-primary-400">"{searchTerm}"</span></h2>
                <span className="text-sm text-text-secondary">({totalResults} نتيجة)</span>
            </div>

            {totalResults === 0 ? (
                <Card className="text-center py-12">
                    <p className="text-text-secondary">لم يتم العثور على أي نتائج. حاول استخدام مصطلح بحث مختلف.</p>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="space-y-6">
                        <ResultCategory title="العملاء" count={searchResults?.clients.length || 0} icon={<User size={18}/>}>
                            {searchResults?.clients.map(client => (
                                <ResultItem key={client.id} onClick={() => handleClientClick(client.id)}>
                                    <p className="font-semibold text-text-primary">{client.name}</p>
                                    <p className="text-xs text-text-secondary">{client.email}</p>
                                </ResultItem>
                            ))}
                        </ResultCategory>

                        <ResultCategory title="الطلبات" count={searchResults?.orders.length || 0} icon={<ShoppingCart size={18}/>}>
                            {searchResults?.orders.map(order => (
                                <ResultItem key={order.id} onClick={() => handleResultClick('orders', order.id)}>
                                    <p className="font-semibold text-text-primary">طلب #{order.id.substring(0,8)}</p>
                                    <p className="text-xs text-text-secondary">{appData.services.find(s => s.id === order.service_id)?.service_name}</p>
                                </ResultItem>
                            ))}
                        </ResultCategory>
                    </div>

                    <div className="space-y-6">
                        <ResultCategory title="الفواتير" count={searchResults?.invoices.length || 0} icon={<FileText size={18}/>}>
                            {searchResults?.invoices.map(invoice => (
                                <ResultItem key={invoice.id} onClick={() => handleResultClick('invoices', invoice.id)}>
                                    <p className="font-semibold text-text-primary">فاتورة #{invoice.id.substring(0,8)}</p>
                                    <p className="text-xs text-text-secondary">للعميل: {appData.users.find(u => u.id === invoice.user_id)?.name}</p>
                                </ResultItem>
                            ))}
                        </ResultCategory>

                        <ResultCategory title="المهام" count={searchResults?.tasks.length || 0} icon={<CheckSquare size={18}/>}>
                            {searchResults?.tasks.map(task => (
                                <ResultItem key={task.id} onClick={() => handleResultClick('tasks', task.task_name)}>
                                    <p className="font-semibold text-text-primary">{task.task_name}</p>
                                    <p className="text-xs text-text-secondary">طلب #{task.order_id.substring(0,8)}</p>
                                </ResultItem>
                            ))}
                        </ResultCategory>
                    </div>

                    <div className="space-y-6">
                        <ResultCategory title="الحملات" count={searchResults?.campaigns.length || 0} icon={<Target size={18}/>}>
                            {searchResults?.campaigns.map(campaign => (
                                <ResultItem key={campaign.id} onClick={() => handleResultClick('campaigns', campaign.platform)}>
                                    <p className="font-semibold text-text-primary">{campaign.platform}</p>
                                    <p className="text-xs text-text-secondary truncate">{campaign.goals}</p>
                                </ResultItem>
                            ))}
                        </ResultCategory>
                        
                        <ResultCategory title="الملفات" count={searchResults?.files.length || 0} icon={<FileIcon size={18}/>}>
                            {searchResults?.files.map(file => (
                                <ResultItem key={file.id} onClick={() => handleResultClick('files', file.file_name || '')}>
                                    <p className="font-semibold text-text-primary truncate">{file.file_name}</p>
                                    <p className="text-xs text-text-secondary">طلب #{file.order_id.substring(0,8)}</p>
                                </ResultItem>
                            ))}
                        </ResultCategory>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GlobalSearch;
