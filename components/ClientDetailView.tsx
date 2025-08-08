
import React, { useState, useEffect } from 'react';
import { Card } from './common/Card';
import { User, Order, InvoiceWithDetails, Task, ProjectFile, BusinessProfile, UserActivity, AppData } from '../types';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { generateClientSummary } from '../services/geminiService';
import { supabase } from '../services/supabaseClient';
import { BarChart as BarChartIcon, User as UserIcon, FileText, CheckSquare, File as FileIcon, MessageSquare, Briefcase, Star, Loader, ArrowRight, Download, DollarSign, Package, AlertTriangle, Image as ImageIcon, Video } from 'lucide-react';
import { NotificationData } from './common/Notification';
import { calculateTotals, getStatus, getItemsForInvoice } from '../utils/invoiceUtils';

interface ClientDetailViewProps extends AppData {
    client: User;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    onDataChange: (table: string) => void;
    onBack: () => void;
}

type Tab = 'overview' | 'orders' | 'invoices' | 'tasks' | 'files' | 'communications' | 'profile';

const StatCard = ({ title, value, icon }: { title: string, value: string | number, icon: React.ReactNode }) => (
    <div className="bg-background p-4 rounded-lg border border-border-color">
        <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-900/50 rounded-md">
                {icon}
            </div>
            <div>
                <p className="text-xl font-bold text-text-primary">{value}</p>
                <h3 className="text-xs font-medium text-text-secondary">{title}</h3>
            </div>
        </div>
    </div>
);

const FileTypeIcons: { [key: string]: React.ReactNode } = {
    'image/': <ImageIcon size={24} className="text-teal-400" />,
    'video/': <Video size={24} className="text-rose-400" />,
    'application/pdf': <FileText size={24} className="text-red-500" />,
    'default': <FileIcon size={24} className="text-gray-400" />,
};

const getFileIcon = (fileType: string | null) => {
    if (!fileType) return FileTypeIcons.default;
    for (const key in FileTypeIcons) {
        if (fileType.startsWith(key)) {
            return FileTypeIcons[key];
        }
    }
    return FileTypeIcons.default;
}

export const ClientDetailView: React.FC<ClientDetailViewProps> = (props) => {
    const { client, orders, invoices, tickets, userActivity, addNotification, onDataChange, onBack, tasks, files, services, businessProfiles, reviews, users } = props;

    const [activeTab, setActiveTab] = useState<Tab>('overview');
    const [aiSummary, setAiSummary] = useState('');
    const [isSummaryLoading, setIsSummaryLoading] = useState(true);
    const [newNote, setNewNote] = useState('');

    useEffect(() => {
        const fetchSummary = async () => {
            setIsSummaryLoading(true);
            try {
                const summary = await generateClientSummary({ orders, invoices, tickets });
                setAiSummary(summary);
            } catch (error) {
                setAiSummary("فشل توليد الملخص الذكي.");
                console.error(error);
            } finally {
                setIsSummaryLoading(false);
            }
        };
        fetchSummary();
    }, [client.id, orders, invoices, tickets]);
    
    const handleAddNote = async () => {
        if (!newNote.trim()) return;
        const noteData: Partial<UserActivity> = {
            user_id: client.id,
            activity_type: 'note',
            activity_details: { note: newNote },
        };
        const { error } = await supabase.from('user_activity').insert(noteData);
        if (error) {
            addNotification({ message: `فشل إضافة الملاحظة: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تمت إضافة الملاحظة بنجاح.', type: 'success' });
            onDataChange('user_activity');
            setNewNote('');
        }
    };

    const TabButton = ({ tab, label, icon }: { tab: Tab, label: string, icon: React.ReactNode }) => (
        <button onClick={() => setActiveTab(tab)} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === tab ? 'bg-primary-600 text-white' : 'text-text-secondary hover:bg-container'}`}>
            {icon}
            {label}
        </button>
    );

    const renderTabContent = () => {
        switch (activeTab) {
            case 'overview': {
                const totalSpent = invoices.reduce((sum, inv) => sum + inv.payments.reduce((pSum, p) => pSum + p.amount, 0), 0);
                const openTasks = tasks.filter(t => t.status !== 'done').length;
                const openTicketsCount = tickets.filter(t => t.status === 'open' || t.status === 'in_progress').length;
                const recentOrders = orders.filter(o => o.status === 'in_progress').slice(0, 3);
                const overdueInvoices = invoices.filter(inv => {
                    const items = getItemsForInvoice(inv, services);
                    return getStatus({ ...inv, items }) === 'overdue';
                }).slice(0, 3);

                return (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <StatCard title="إجمالي الطلبات" value={orders.length} icon={<Package size={20} className="text-primary-400" />} />
                                <StatCard title="إجمالي المنفق" value={`${totalSpent.toLocaleString()} ج.م`} icon={<DollarSign size={20} className="text-green-400" />} />
                                <StatCard title="المهام المفتوحة" value={openTasks} icon={<CheckSquare size={20} className="text-yellow-400" />} />
                                <StatCard title="تذاكر الدعم المفتوحة" value={openTicketsCount} icon={<AlertTriangle size={20} className="text-orange-400" />} />
                            </div>
                            <Card className="!bg-background">
                                <h4 className="font-semibold mb-3">الطلبات النشطة الأخيرة</h4>
                                <div className="space-y-2">
                                    {recentOrders.length > 0 ? recentOrders.map(order => (
                                        <div key={order.id} className="p-2 bg-container rounded-md text-sm flex justify-between">
                                            <span>{services.find(s => s.id === order.service_id)?.service_name || 'خدمة'}</span>
                                            <span className="text-blue-400 font-semibold">{order.status}</span>
                                        </div>
                                    )) : <p className="text-text-secondary text-sm text-center">لا توجد طلبات نشطة.</p>}
                                </div>
                            </Card>
                        </div>
                        <div className="lg:col-span-1 space-y-6">
                            <Card className="!bg-background">
                                <h4 className="font-semibold mb-3">الفواتير المتأخرة</h4>
                                <div className="space-y-2">
                                    {overdueInvoices.length > 0 ? overdueInvoices.map(invoice => (
                                        <div key={invoice.id} className="p-2 bg-container rounded-md text-sm flex justify-between">
                                            <span>فاتورة #{invoice.id.substring(0, 8)}</span>
                                            <span className="text-red-400 font-semibold">متأخرة</span>
                                        </div>
                                    )) : <p className="text-text-secondary text-sm text-center">لا توجد فواتير متأخرة.</p>}
                                </div>
                            </Card>
                             <Card className="!bg-background">
                                <h4 className="font-semibold mb-3">أحدث المراجعات</h4>
                                <div className="space-y-2">
                                    {reviews.length > 0 ? reviews.slice(0, 3).map(review => (
                                        <div key={review.id} className="p-2 bg-container rounded-md text-sm flex justify-between items-center">
                                            <span>{review.services?.service_name || 'خدمة'}</span>
                                            <div className="flex">{[...Array(5)].map((_, i) => <Star key={i} size={14} className={i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'} />)}</div>
                                        </div>
                                    )) : <p className="text-text-secondary text-sm text-center">لا توجد مراجعات.</p>}
                                </div>
                            </Card>
                        </div>
                    </div>
                );
            }
            case 'orders': {
                 const getStatusClass = (status: Order['status']) => {
                    switch(status) {
                        case 'completed': return 'bg-green-500/20 text-green-400';
                        case 'in_progress': return 'bg-blue-500/20 text-blue-400';
                        case 'on_hold': return 'bg-yellow-500/20 text-yellow-400';
                        case 'pending': return 'bg-gray-500/20 text-gray-400';
                        case 'cancelled': return 'bg-red-500/20 text-red-400';
                        default: return 'bg-gray-500/20 text-gray-400';
                    }
                };
                return (
                     <table className="w-full text-sm text-right text-text-secondary">
                        <thead className="text-xs text-text-primary uppercase bg-background">
                            <tr>
                                <th className="px-4 py-3">رقم الطلب</th>
                                <th className="px-4 py-3">الخدمة</th>
                                <th className="px-4 py-3">الحالة</th>
                                <th className="px-4 py-3">تاريخ الإنشاء</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map(order => (
                                 <tr key={order.id} className="border-b border-border-color hover:bg-container">
                                    <td className="px-4 py-4 font-mono text-xs">#{order.id.substring(0,8)}</td>
                                    <td className="px-4 py-4 font-semibold text-text-primary">{services.find(s => s.id === order.service_id)?.service_name || 'N/A'}</td>
                                    <td className="px-4 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(order.status)}`}>{order.status}</span></td>
                                    <td className="px-4 py-4">{new Date(order.created_at).toLocaleDateString('ar-EG')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                );
            }
            case 'invoices': {
                const getStatusClass = (status: InvoiceWithDetails['status']) => {
                    switch(status) {
                        case 'paid': return 'bg-green-500/20 text-green-400';
                        case 'overdue': return 'bg-red-500/20 text-red-400';
                        case 'partially_paid': return 'bg-sky-500/20 text-sky-400';
                        case 'unpaid': return 'bg-yellow-500/20 text-yellow-400';
                        case 'draft': return 'bg-gray-500/20 text-gray-400';
                        case 'cancelled': return 'bg-slate-500/20 text-slate-400';
                        default: return 'bg-gray-500/20 text-gray-400';
                    }
                };
                return (
                     <table className="w-full text-sm text-right text-text-secondary">
                        <thead className="text-xs text-text-primary uppercase bg-background">
                            <tr>
                                <th className="px-4 py-3">رقم الفاتورة</th>
                                <th className="px-4 py-3">المجموع</th>
                                <th className="px-4 py-3">المدفوع</th>
                                <th className="px-4 py-3">المتبقي</th>
                                <th className="px-4 py-3">الحالة</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.map(invoice => {
                                const items = getItemsForInvoice(invoice, services);
                                const { total, paid, due } = calculateTotals({ items, payments: invoice.payments });
                                const status = getStatus({ ...invoice, items });
                                return (
                                    <tr key={invoice.id} className="border-b border-border-color hover:bg-container">
                                        <td className="px-4 py-4 font-mono text-xs">#{invoice.id.substring(0,8)}</td>
                                        <td className="px-4 py-4">ج.م {total.toLocaleString()}</td>
                                        <td className="px-4 py-4 text-green-400">ج.م {paid.toLocaleString()}</td>
                                        <td className="px-4 py-4 font-bold">ج.م {due.toLocaleString()}</td>
                                        <td className="px-4 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(status)}`}>{status}</span></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                );
            }
            case 'tasks': {
                const getStatusClass = (status: Task['status']) => {
                     switch(status) {
                        case 'done': return { bg: 'bg-green-500/10', text: 'text-green-400' };
                        case 'in_progress': return { bg: 'bg-blue-500/10', text: 'text-blue-400' };
                        case 'in_review': return { bg: 'bg-yellow-500/10', text: 'text-yellow-400' };
                        case 'to_do': return { bg: 'bg-gray-500/10', text: 'text-gray-400' };
                        default: return { bg: 'bg-gray-500/10', text: 'text-gray-400' };
                    }
                };
                 return (
                     <table className="w-full text-sm text-right text-text-secondary">
                        <thead className="text-xs text-text-primary uppercase bg-background">
                            <tr>
                                <th className="px-6 py-3">اسم المهمة</th>
                                <th className="px-6 py-3">الحالة</th>
                                <th className="px-6 py-3">مُسندة إلى</th>
                                <th className="px-6 py-3">تاريخ التسليم</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tasks.map(task => (
                                <tr key={task.id} className="border-b border-border-color hover:bg-container">
                                    <td className="px-6 py-4 font-medium text-text-primary">{task.task_name}</td>
                                    <td className="px-6 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(task.status).bg} ${getStatusClass(task.status).text}`}>{task.status}</span></td>
                                    <td className="px-6 py-4">{users.find(u => u.id === task.assigned_to)?.name || 'غير مسندة'}</td>
                                    <td className="px-6 py-4">{task.due_date ? new Date(task.due_date).toLocaleDateString('ar-EG') : 'غير محدد'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                );
            }
            case 'files': {
                return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {files.map(file => (
                            <div key={file.id} className="bg-background p-4 rounded-lg border border-border-color flex flex-col items-center text-center">
                                <div className="mb-3">{getFileIcon(file.file_type)}</div>
                                <p className="font-semibold text-text-primary text-sm break-all truncate w-full" title={file.file_name || 'ملف'}>{file.file_name || 'ملف'}</p>
                                <p className="text-xs text-text-secondary mt-1">طلب #{file.order_id.substring(0,8)}</p>
                                 <a href={file.file_url} target="_blank" rel="noopener noreferrer" className="mt-4 p-2 bg-green-500/20 text-green-400 rounded-full hover:bg-green-500/30"><Download size={16}/></a>
                            </div>
                        ))}
                        {files.length === 0 && <p className="text-center text-text-secondary p-4 col-span-full">لا توجد ملفات لهذا العميل.</p>}
                    </div>
                );
            }
            case 'communications':
                 return (
                    <div>
                        <div className="flex gap-2 mb-4">
                           <Input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="أضف ملاحظة جديدة عن اتصال أو اجتماع..." />
                           <Button onClick={handleAddNote}>إضافة</Button>
                        </div>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {userActivity.map(activity => (
                                <div key={activity.id} className="p-3 bg-background rounded-lg border border-border-color">
                                    <p className="text-sm text-text-primary">{activity.activity_details.note}</p>
                                    <p className="text-xs text-text-secondary mt-1">{new Date(activity.created_at).toLocaleString('ar-EG')}</p>
                                </div>
                            ))}
                            {userActivity.length === 0 && <p className="text-center text-text-secondary p-4">لا يوجد سجل تواصل.</p>}
                        </div>
                    </div>
                );
            case 'profile': {
                 return (
                    <div>
                        {businessProfiles.map(profile => (
                            <Card key={profile.id} className="!bg-background space-y-3">
                                <h4 className="font-bold text-lg text-text-primary">{profile.company_name}</h4>
                                <div>
                                    <h5 className="font-semibold text-sm text-text-secondary">رابط الصفحة</h5>
                                    <a href={profile.page_link || '#'} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">{profile.page_link}</a>
                                </div>
                                <div>
                                    <h5 className="font-semibold text-sm text-text-secondary">الكلمات المفتاحية</h5>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {profile.keywords?.map(kw => <span key={kw} className="bg-container text-text-primary text-xs font-medium px-2.5 py-0.5 rounded-full">{kw}</span>)}
                                    </div>
                                </div>
                                 <div>
                                    <h5 className="font-semibold text-sm text-text-secondary">الهاشتاقات</h5>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {profile.hashtags?.map(tag => <span key={tag} className="bg-container text-text-primary text-xs font-medium px-2.5 py-0.5 rounded-full">{tag}</span>)}
                                    </div>
                                </div>
                            </Card>
                        ))}
                        {businessProfiles.length === 0 && <p className="text-center text-text-secondary p-4">لا يوجد ملف تجاري لهذا العميل.</p>}
                    </div>
                );
            }
            default:
                return <p>محتوى التبويب...</p>;
        }
    };

    return (
        <div className="space-y-6">
            <Card className="!bg-indigo-900/20 !border-indigo-700">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 className="text-2xl font-bold text-white">{client.name}</h2>
                        <p className="text-indigo-300">{client.email}</p>
                        <p className="text-indigo-300">{client.phone_number}</p>
                    </div>
                    <div className="text-right">
                        <Button onClick={onBack} variant="secondary">
                            <ArrowRight size={16} className="ms-2" />
                            العودة
                        </Button>
                    </div>
                </div>
                <div className="mt-4 p-3 bg-background/50 rounded-lg">
                    <h4 className="font-semibold text-indigo-200 text-sm mb-1">ملخص ذكي (AI)</h4>
                    {isSummaryLoading ? (
                        <div className="flex items-center gap-2 text-text-secondary text-sm">
                            <Loader size={16} className="animate-spin" />
                            <span>جاري تحليل بيانات العميل...</span>
                        </div>
                    ) : (
                        <p className="text-sm text-indigo-200 italic">{aiSummary}</p>
                    )}
                </div>
            </Card>

            <div className="flex items-center gap-2 p-2 bg-container rounded-lg border border-border-color overflow-x-auto">
                <TabButton tab="overview" label="نظرة عامة" icon={<BarChartIcon size={16} />} />
                <TabButton tab="orders" label="الطلبات" icon={<Package size={16} />} />
                <TabButton tab="invoices" label="الفواتير" icon={<FileText size={16} />} />
                <TabButton tab="tasks" label="المهام" icon={<CheckSquare size={16} />} />
                <TabButton tab="files" label="الملفات" icon={<FileIcon size={16} />} />
                <TabButton tab="communications" label="سجل التواصل" icon={<MessageSquare size={16} />} />
                <TabButton tab="profile" label="الملف التجاري" icon={<Briefcase size={16} />} />
            </div>

            <Card>
                {renderTabContent()}
            </Card>
        </div>
    );
};
