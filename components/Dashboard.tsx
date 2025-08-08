
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { AppData, Page, UserRole } from '../types';
import { NotificationData } from './common/Notification';
import { supabase } from '../services/supabaseClient';
import { generateSimpleTextResponse } from '../services/geminiService';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { AlertTriangle, CheckSquare, FileText, Loader, Bot, Zap, Plus, UserPlus, Calendar, ExternalLink } from 'lucide-react';
import { getStatus, getItemsForInvoice } from '../utils/invoiceUtils';

interface FocusDashboardProps {
    appData: AppData;
    onDataChange: (table: string, id?: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    setPage: (page: Page) => void;
    currentUserRole: UserRole;
}

const FocusDashboard: React.FC<FocusDashboardProps> = ({ appData, onDataChange, addNotification, setPage, currentUserRole }) => {
    const [aiSuggestion, setAiSuggestion] = useState('');
    const [isSuggestionLoading, setIsSuggestionLoading] = useState(true);

    const { invoices, services, tasks, tickets, users } = appData;

    const overdueInvoices = useMemo(() => {
        return invoices.filter(invoice => {
            const items = getItemsForInvoice(invoice, services);
            return getStatus({ ...invoice, items }) === 'overdue';
        }).slice(0, 5);
    }, [invoices, services]);

    const tasksDueToday = useMemo(() => {
        const today = new Date();
        today.setHours(23, 59, 59, 999); // End of today
        return tasks.filter(task =>
            task.status !== 'done' && task.due_date && new Date(task.due_date) <= today
        ).sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());
    }, [tasks]);

    const openTickets = useMemo(() => {
        return tickets.filter(ticket => ticket.status === 'open' || ticket.status === 'in_progress')
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, 5);
    }, [tickets]);
    
    const upcomingTasks = useMemo(() => {
        const today = new Date();
        const nextWeek = new Date();
        nextWeek.setDate(today.getDate() + 7);
        today.setHours(0,0,0,0);

        return tasks.filter(task => {
            if (task.status === 'done' || !task.due_date) return false;
            const dueDate = new Date(task.due_date);
            return dueDate > today && dueDate <= nextWeek;
        }).sort((a,b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());
    }, [tasks]);

    useEffect(() => {
        const getSuggestion = async () => {
            setIsSuggestionLoading(true);
            try {
                const prompt = `You are an executive assistant AI for an agency manager. Based on this daily snapshot, give a single, encouraging, and actionable sentence in Arabic on what to focus on first. Be very brief. Snapshot: ${overdueInvoices.length} فواتير متأخرة, ${tasksDueToday.length} مهام مستحقة اليوم, ${openTickets.length} تذاكر دعم جديدة.`;
                const suggestion = await generateSimpleTextResponse(prompt);
                setAiSuggestion(suggestion);
            } catch (error) {
                console.error("Failed to get AI suggestion:", error);
                setAiSuggestion("لا يمكن تحميل الاقتراح حاليًا. يوم موفق!");
            } finally {
                setIsSuggestionLoading(false);
            }
        };
        getSuggestion();
    }, [overdueInvoices.length, tasksDueToday.length, openTickets.length]);

    const handleCompleteTask = useCallback(async (taskId: string) => {
        const { error } = await supabase.from('tasks').update({ status: 'done' }).match({ id: taskId });
        if (error) {
            addNotification({ message: 'فشل تحديث المهمة', type: 'error' });
        } else {
            addNotification({ message: 'تم إكمال المهمة بنجاح!', type: 'success' });
            onDataChange('tasks', taskId);
        }
    }, [addNotification, onDataChange]);

    const roleName = { admin: "مدير", marketer: "مسوق", designer: "مصمم" }[currentUserRole];

    const ActionCard = ({ title, items, icon, emptyText, renderItem }: { title: string, items: any[], icon: React.ReactNode, emptyText: string, renderItem: (item: any, index: number) => React.ReactNode }) => (
        <Card className="flex-1 flex flex-col">
            <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">{icon} {title}</h3>
            <div className="flex-grow space-y-2 overflow-y-auto pr-1">
                {items.length > 0 ? items.map(renderItem) : <p className="text-center text-sm text-text-secondary py-8">{emptyText}</p>}
            </div>
        </Card>
    );

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-text-primary">صباح الخير، {roleName}</h2>
            
            <Card className="!bg-indigo-900/30 !border-indigo-700">
                 <div className="flex items-center gap-3">
                    <Bot className="text-indigo-300" size={24}/>
                    <div>
                        <h3 className="font-semibold text-white">اقتراح اليوم</h3>
                        {isSuggestionLoading ? <Loader size={16} className="animate-spin text-indigo-300 mt-1" /> : <p className="text-sm text-indigo-200">{aiSuggestion}</p>}
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <ActionCard
                    title="عاجل ويتطلب انتباه"
                    items={[...overdueInvoices, ...openTickets]}
                    icon={<AlertTriangle className="text-red-400" />}
                    emptyText="لا توجد عناصر عاجلة. عمل رائع!"
                    renderItem={(item) => 'amount' in item ? ( // It's an invoice
                         <div key={item.id} className="p-3 bg-background rounded-lg flex justify-between items-center">
                            <div>
                                <p className="font-semibold text-sm text-red-400">فاتورة متأخرة</p>
                                <p className="text-xs text-text-secondary">للعميل: {users.find(u => u.id === item.user_id)?.name || 'غير معروف'}</p>
                            </div>
                            <Button size="sm" onClick={() => { setPage('invoices'); }}>عرض</Button>
                        </div>
                    ) : ( // It's a ticket
                        <div key={item.id} className="p-3 bg-background rounded-lg flex justify-between items-center">
                            <div>
                                <p className="font-semibold text-sm text-yellow-400">{item.subject}</p>
                                <p className="text-xs text-text-secondary">للعميل: {users.find(u => u.id === item.user_id)?.name || 'غير محدد'}</p>
                            </div>
                             <Button size="sm" onClick={() => setPage('tickets')}>متابعة</Button>
                        </div>
                    )}
                />

                <ActionCard
                    title="مهام اليوم"
                    items={tasksDueToday}
                    icon={<CheckSquare className="text-blue-400" />}
                    emptyText="لا توجد مهام مستحقة اليوم."
                    renderItem={(task) => (
                         <div key={task.id} className="p-3 bg-background rounded-lg flex justify-between items-center group">
                            <div>
                                <p className="font-semibold text-sm text-text-primary">{task.task_name}</p>
                                <p className="text-xs text-text-secondary">الطلب: #{task.order_id.substring(0,8)}</p>
                            </div>
                            <Button size="sm" variant="secondary" onClick={() => handleCompleteTask(task.id)} className="!p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <CheckSquare size={16} className="text-green-400" />
                            </Button>
                        </div>
                    )}
                />

                <div className="space-y-6">
                    <Card className="flex-1">
                        <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2"><Zap className="text-green-400" /> إجراءات سريعة</h3>
                        <div className="grid grid-cols-2 gap-2">
                           <Button variant="secondary" onClick={() => setPage('orders')}><Plus size={14} className="ms-1" /> طلب</Button>
                           <Button variant="secondary" onClick={() => setPage('crm')}><UserPlus size={14} className="ms-1"/> عميل</Button>
                           <Button variant="secondary" onClick={() => setPage('tasks')}><CheckSquare size={14} className="ms-1"/> مهمة</Button>
                           <Button variant="secondary" onClick={() => setPage('invoices')}><FileText size={14} className="ms-1"/> فاتورة</Button>
                        </div>
                    </Card>
                    <ActionCard
                        title="نظرة على الأسبوع"
                        items={upcomingTasks.slice(0, 4)}
                        icon={<Calendar className="text-purple-400" />}
                        emptyText="لا توجد مهام قادمة هذا الأسبوع."
                        renderItem={(task) => (
                             <div key={task.id} className="p-3 bg-background rounded-lg flex justify-between items-center">
                                <p className="font-semibold text-sm text-text-primary">{task.task_name}</p>
                                <p className="text-xs text-text-secondary">{new Date(task.due_date!).toLocaleDateString('ar-EG', { weekday: 'long' })}</p>
                            </div>
                        )}
                    />
                </div>
            </div>
        </div>
    );
};

export default FocusDashboard;
