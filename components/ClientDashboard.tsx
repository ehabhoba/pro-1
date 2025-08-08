


import React, { useState } from 'react';
import { Card } from './common/Card';
import { User, Order, InvoiceWithDetails, Task, ProjectFile, ClientReview, Service, AppData } from '../types';
import { ShoppingCart, FileText, CheckSquare, File, DollarSign, Clock, Ticket as TicketIcon, UploadCloud, Star } from 'lucide-react';
import { calculateTotals, getStatus, getItemsForInvoice } from '../utils/invoiceUtils';
import { Button } from './common/Button';
import { ClientTicketModal } from './ClientTicketModal';
import { ClientUploadModal } from './ClientUploadModal';
import { NotificationData } from './common/Notification';
import { ClientReviewModal } from './ClientReviewModal';

interface ClientDashboardProps extends Pick<AppData, 'orders'|'invoices'|'tasks'|'files'|'reviews'|'services'> {
    client: User;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    onDataChange: (table: string) => void;
    createDbNotification: (message: string) => Promise<void>;
}

const InfoCard = ({ title, value, icon }: { title: string, value: string | number, icon: React.ReactNode }) => (
    <Card className="flex items-center gap-4">
        <div className="p-3 bg-primary-800/50 rounded-lg">{icon}</div>
        <div>
            <p className="text-2xl font-bold text-text-primary">{value}</p>
            <h3 className="text-sm font-medium text-text-secondary">{title}</h3>
        </div>
    </Card>
);

const StarRatingDisplay = ({ rating }: { rating: number }) => (
    <div className="flex">
        {[...Array(5)].map((_, i) => (
            <Star key={i} size={16} className={i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'} />
        ))}
    </div>
);


export const ClientDashboard: React.FC<ClientDashboardProps> = ({ client, orders, invoices, tasks, files, reviews, services, addNotification, onDataChange, createDbNotification }) => {
    
    const [isTicketModalOpen, setTicketModalOpen] = useState(false);
    const [isUploadModalOpen, setUploadModalOpen] = useState(false);
    const [reviewModalOrder, setReviewModalOrder] = useState<Order | null>(null);

    const activeOrders = orders.filter(o => o.status === 'in_progress').length;
    const completedOrders = orders.filter(o => o.status === 'completed');

    const outstandingInvoices = invoices.filter(i => {
        const items = getItemsForInvoice(i, services);
        const status = getStatus({ ...i, items });
        return status === 'unpaid' || status === 'overdue' || status === 'partially_paid'
    });
    const totalDue = outstandingInvoices.reduce((sum, inv) => {
        const items = getItemsForInvoice(inv, services);
        return sum + calculateTotals({ payments: inv.payments, items }).due
    }, 0);
    const pendingTasks = tasks.filter(t => t.status !== 'done').length;

    const getOrderStatusClass = (status: Order['status']) => {
        switch(status) {
            case 'completed': return 'text-green-400';
            case 'in_progress': return 'text-blue-400';
            case 'on_hold': return 'text-yellow-400';
            case 'pending': return 'text-gray-400';
            case 'cancelled': return 'text-red-400';
            default: return 'text-gray-400';
        }
    };

    const getInvoiceStatusClass = (status: InvoiceWithDetails['status']) => {
        switch(status) {
            case 'paid': return 'text-green-400';
            case 'overdue': return 'text-red-400';
            case 'partially_paid': return 'text-sky-400';
            case 'unpaid': return 'text-yellow-400';
            case 'draft': return 'text-gray-400';
            case 'cancelled': return 'text-slate-400';
            default: return 'text-gray-400';
        }
    };
    
    const serviceForOrder = (order: Order) => services.find(s => s.id === order.service_id);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
                 <h2 className="text-2xl font-bold text-text-primary">أهلاً بك، {client.name}</h2>
                 <div className="flex gap-4">
                    <Button onClick={() => setTicketModalOpen(true)}>
                        <TicketIcon size={16} className="ms-2" /> فتح تذكرة دعم
                    </Button>
                    <Button onClick={() => setUploadModalOpen(true)} variant="secondary">
                        <UploadCloud size={16} className="ms-2" /> رفع ملف
                    </Button>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <InfoCard title="الطلبات النشطة" value={activeOrders} icon={<ShoppingCart size={24} className="text-primary-400" />} />
                <InfoCard title="الفواتير المستحقة" value={`ج.م ${totalDue.toLocaleString()}`} icon={<DollarSign size={24} className="text-primary-400" />} />
                <InfoCard title="المهام المتبقية" value={pendingTasks} icon={<Clock size={24} className="text-primary-400" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><ShoppingCart size={18}/> الطلبات الأخيرة</h3>
                    <div className="space-y-2 max-h-80 overflow-y-auto p-1">
                        {orders.slice(0, 5).map(order => (
                            <div key={order.id} className="p-3 bg-background rounded-lg border border-border-color flex justify-between items-center">
                                <div>
                                    <p className="font-semibold text-sm text-text-primary">{serviceForOrder(order)?.service_name || `طلب #${order.id.substring(0,8)}`}</p>
                                    <p className="text-xs text-text-secondary">{new Date(order.created_at).toLocaleDateString('ar-EG')}</p>
                                </div>
                                <span className={`text-sm font-bold ${getOrderStatusClass(order.status)}`}>{order.status}</span>
                            </div>
                        ))}
                        {orders.length === 0 && <p className="text-center text-text-secondary p-4">لا توجد طلبات لعرضها.</p>}
                    </div>
                </Card>

                <Card>
                    <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><FileText size={18}/> الفواتير المستحقة</h3>
                    <div className="space-y-2 max-h-80 overflow-y-auto p-1">
                        {outstandingInvoices.map(invoice => {
                            const items = getItemsForInvoice(invoice, services);
                            const { due } = calculateTotals({ payments: invoice.payments, items });
                            const status = getStatus({ ...invoice, items });
                            return (
                                <div key={invoice.id} className="p-3 bg-background rounded-lg border border-border-color flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold text-sm text-text-primary">فاتورة #{invoice.id.substring(0,8)}</p>
                                        <p className={`text-xs font-bold ${getInvoiceStatusClass(status)}`}>{status}</p>
                                    </div>
                                    <span className="text-sm font-bold text-red-400">ج.م {due.toLocaleString()}</span>
                                </div>
                            )
                        })}
                        {outstandingInvoices.length === 0 && <p className="text-center text-text-secondary p-4">لا توجد فواتير مستحقة حالياً.</p>}
                    </div>
                </Card>
            </div>

            <Card>
                <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><Star size={18}/> مراجعة الطلبات المكتملة</h3>
                <div className="space-y-2 max-h-80 overflow-y-auto p-1">
                    {completedOrders.map(order => {
                        const existingReview = reviews.find(r => r.service_id === order.service_id);
                        return (
                            <div key={order.id} className="p-3 bg-background rounded-lg border border-border-color flex justify-between items-center">
                                <div>
                                    <p className="font-semibold text-sm text-text-primary">{serviceForOrder(order)?.service_name || 'خدمة مكتملة'}</p>
                                    <p className="text-xs text-text-secondary">اكتمل في: {new Date(order.updated_at).toLocaleDateString('ar-EG')}</p>
                                </div>
                                {existingReview ? (
                                    <div className="flex items-center gap-2">
                                        <StarRatingDisplay rating={existingReview.rating} />
                                        <span className="text-xs text-green-400">تمت المراجعة</span>
                                    </div>
                                ) : (
                                    <Button size="sm" onClick={() => setReviewModalOrder(order)}>إضافة مراجعة</Button>
                                )}
                            </div>
                        )
                    })}
                    {completedOrders.length === 0 && <p className="text-center text-text-secondary p-4">لا توجد طلبات مكتملة لمراجعتها بعد.</p>}
                </div>
            </Card>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card>
                    <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><CheckSquare size={18}/> مهامك المتبقية</h3>
                    <div className="space-y-2 max-h-80 overflow-y-auto p-1">
                        {tasks.filter(t => t.status !== 'done').slice(0, 5).map(task => (
                            <div key={task.id} className="p-3 bg-background rounded-lg border border-border-color">
                                <p className="font-semibold text-sm text-text-primary">{task.task_name}</p>
                                <p className="text-xs text-text-secondary truncate">{task.task_description}</p>
                            </div>
                        ))}
                        {pendingTasks === 0 && <p className="text-center text-text-secondary p-4">رائع! لا توجد مهام متبقية.</p>}
                    </div>
                </Card>
                
                 <Card>
                    <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><File size={18}/> آخر الملفات</h3>
                    <div className="space-y-2 max-h-80 overflow-y-auto p-1">
                        {files.slice(0, 5).map(file => (
                             <a key={file.id} href={file.file_url} target="_blank" rel="noopener noreferrer" className="p-3 bg-background rounded-lg border border-border-color flex justify-between items-center hover:bg-container transition-colors">
                                <p className="font-semibold text-sm text-text-primary truncate">{file.file_name}</p>
                                <span className="text-xs text-text-secondary">{new Date(file.uploaded_at).toLocaleDateString('ar-EG')}</span>
                            </a>
                        ))}
                        {files.length === 0 && <p className="text-center text-text-secondary p-4">لا توجد ملفات مرفوعة بعد.</p>}
                    </div>
                </Card>
            </div>

            <ClientTicketModal 
                isOpen={isTicketModalOpen} 
                onClose={() => setTicketModalOpen(false)} 
                client={client} 
                addNotification={addNotification} 
                onDataChange={onDataChange}
                createDbNotification={createDbNotification} 
            />
            <ClientUploadModal 
                isOpen={isUploadModalOpen} 
                onClose={() => setUploadModalOpen(false)} 
                client={client} 
                orders={orders} 
                addNotification={addNotification} 
                onDataChange={onDataChange}
                createDbNotification={createDbNotification} 
            />
            {reviewModalOrder && (
                 <ClientReviewModal 
                    isOpen={!!reviewModalOrder}
                    onClose={() => setReviewModalOrder(null)}
                    client={client}
                    order={reviewModalOrder}
                    service={serviceForOrder(reviewModalOrder)}
                    addNotification={addNotification}
                    onDataChange={onDataChange}
                    createDbNotification={createDbNotification}
                />
            )}
        </div>
    );
};
