

import React, { useState, useMemo, useCallback } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Order, User, Service, GeneratedTask, AppData } from '../types';
import { Plus, Edit, Trash2, ShoppingCart, Bot, Loader, Check } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';
import { generateTasksForOrder } from '../services/geminiService';

interface OrdersManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
    createDbNotification: (message: string) => Promise<void>;
}

export const OrdersManager: React.FC<OrdersManagerProps> = ({ appData, onDataChange, addNotification, searchTerm, createDbNotification }) => {
    const { orders, users, services } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [editingOrder, setEditingOrder] = useState<Partial<Order> | null>(null);
    const [orderForTasks, setOrderForTasks] = useState<Order | null>(null);
    const [generatedTasks, setGeneratedTasks] = useState<GeneratedTask[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);

    const filteredOrders = useMemo(() => {
        if (!searchTerm) return orders;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return orders.filter(order => {
            const clientName = users.find(u => u.id === order.user_id)?.name || '';
            const serviceName = services.find(s => s.id === order.service_id)?.service_name || '';
            return order.id.toLowerCase().includes(lowerCaseSearch) ||
                   clientName.toLowerCase().includes(lowerCaseSearch) ||
                   serviceName.toLowerCase().includes(lowerCaseSearch);
        });
    }, [orders, users, services, searchTerm]);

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

    const handleEdit = (order: Order) => {
        setEditingOrder({ ...order });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        const selectedClientId = users.find(u => u.name === (document.querySelector('select')?.value || ''))?.id;
        setEditingOrder({ status: 'pending', user_id: selectedClientId || undefined });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذا الطلب؟ قد يؤثر هذا على المهام والحملات والفواتير المرتبطة به.')) {
            const { error } = await supabase.from('orders').delete().match({ id });
            if (error) addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            else {
                addNotification({ message: 'تم حذف الطلب بنجاح', type: 'success' });
                onDataChange('orders');
            }
        }
    };

    const handleSave = async () => {
        if (!editingOrder || !editingOrder.user_id || !editingOrder.service_id) {
            addNotification({ message: "يجب اختيار عميل وخدمة للطلب.", type: 'error' });
            return;
        }
        const { id, ...orderData } = editingOrder;
        const isNewOrder = !id;

        const { error } = isNewOrder
            ? await supabase.from('orders').insert(orderData)
            : await supabase.from('orders').update(orderData).match({ id });
        
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ الطلب بنجاح', type: 'success' });
            if (isNewOrder) {
                 const clientName = users.find(u => u.id === editingOrder.user_id)?.name || 'عميل';
                 const serviceName = services.find(s => s.id === editingOrder.service_id)?.service_name || 'خدمة';
                 await createDbNotification(`طلب جديد من "${clientName}" لخدمة "${serviceName}".`);
            }
            onDataChange('orders');
            setIsModalOpen(false);
            setEditingOrder(null);
        }
    };

    const handleOpenAITasks = useCallback(async (order: Order) => {
        setOrderForTasks(order);
        setIsTaskModalOpen(true);
        setIsGenerating(true);
        setGeneratedTasks([]);
        
        const service = services.find(s => s.id === order.service_id);
        if(!service) {
            addNotification({message: "لم يتم العثور على الخدمة المرتبطة بالطلب.", type: 'error'});
            setIsGenerating(false);
            return;
        }

        try {
            const tasks = await generateTasksForOrder(service.service_name, service.description);
            setGeneratedTasks(tasks);
        } catch(e: any) {
            addNotification({message: `فشل توليد المهام: ${e.message}`, type: 'error'});
        } finally {
            setIsGenerating(false);
        }
    }, [services, addNotification]);

    const handleConfirmTasks = async () => {
        if(!orderForTasks || generatedTasks.length === 0) return;
        
        const tasksToInsert = generatedTasks.map(task => ({
            ...task,
            order_id: orderForTasks.id,
            status: 'to_do',
        }));

        const { error } = await supabase.from('tasks').insert(tasksToInsert);
        if (error) {
            addNotification({message: `فشل إضافة المهام: ${error.message}`, type: 'error'});
        } else {
            addNotification({message: `تمت إضافة ${generatedTasks.length} مهام بنجاح!`, type: 'success'});
            onDataChange('tasks');
            setIsTaskModalOpen(false);
            setOrderForTasks(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                    <ShoppingCart className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة الطلبات</h2>
                </div>
                <Button onClick={handleAdd}><Plus size={16} className="ms-2" /> إضافة طلب جديد</Button>
            </div>
            {orders.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد طلبات لهذا العميل.</p>}
            
            <div className="min-h-[200px]">
                {filteredOrders.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-4 py-3">رقم الطلب</th>
                                    <th className="px-4 py-3">العميل</th>
                                    <th className="px-4 py-3">الخدمة</th>
                                    <th className="px-4 py-3">الحالة</th>
                                    <th className="px-4 py-3">تاريخ الإنشاء</th>
                                    <th className="px-4 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map(order => (
                                    <tr key={order.id} className="border-b border-border-color hover:bg-container">
                                        <td className="px-4 py-4 font-mono text-xs">#{order.id.substring(0,8)}</td>
                                        <td className="px-4 py-4 font-semibold text-text-primary">{users.find(u => u.id === order.user_id)?.name || 'N/A'}</td>
                                        <td className="px-4 py-4">{services.find(s => s.id === order.service_id)?.service_name || 'N/A'}</td>
                                        <td className="px-4 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(order.status)}`}>{order.status}</span></td>
                                        <td className="px-4 py-4">{new Date(order.created_at).toLocaleDateString('ar-EG')}</td>
                                        <td className="px-4 py-4 flex gap-2">
                                            <button onClick={() => handleOpenAITasks(order)} className="text-purple-400 hover:text-purple-300" title="توليد مهام بالذكاء الاصطناعي"><Bot size={16}/></button>
                                            <button onClick={() => handleEdit(order)} className="text-blue-400 hover:text-blue-300" title="تعديل"><Edit size={16}/></button>
                                            <button onClick={() => handleDelete(order.id)} className="text-red-400 hover:text-red-300" title="حذف"><Trash2 size={16}/></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center text-text-secondary p-8">لا توجد طلبات مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingOrder?.id ? 'تعديل طلب' : 'إضافة طلب جديد'}>
                <div className="space-y-4">
                    <select value={editingOrder?.user_id || ''} onChange={e => setEditingOrder({...editingOrder, user_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">اختر العميل...</option>
                        {users.filter(u => u.role === 'client').map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                     <select value={editingOrder?.service_id || ''} onChange={e => setEditingOrder({...editingOrder, service_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">اختر الخدمة...</option>
                        {services.filter(s => s.is_active).map(service => <option key={service.id} value={service.id}>{service.service_name} (ج.م {service.base_price})</option>)}
                    </select>
                     <select value={editingOrder?.status || 'pending'} onChange={e => setEditingOrder({...editingOrder, status: e.target.value as Order['status']})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="pending">معلق</option>
                        <option value="in_progress">قيد التنفيذ</option>
                        <option value="on_hold">قيد الانتظار</option>
                        <option value="completed">مكتمل</option>
                        <option value="cancelled">ملغي</option>
                    </select>
                    <textarea placeholder="ملاحظات الطلب" value={editingOrder?.notes || ''} onChange={e => setEditingOrder({...editingOrder, notes: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ</Button>
                    </div>
                </div>
            </Modal>
            
            <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title={`توليد مهام للطلب #${orderForTasks?.id.substring(0,8)}`}>
                 <div className="space-y-4">
                     {isGenerating && <div className="flex justify-center items-center p-8"><Loader className="animate-spin text-primary-500" size={32}/></div>}
                     {!isGenerating && generatedTasks.length === 0 && <p className="text-center text-text-secondary p-8">لم يتم توليد مهام. حاول مرة أخرى.</p>}
                     {!isGenerating && generatedTasks.length > 0 && (
                         <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                            <p className="text-sm text-text-secondary">تم اقتراح المهام التالية. يمكنك تأكيد إضافتها للنظام.</p>
                             {generatedTasks.map((task, index) => (
                                 <div key={index} className="p-3 bg-background rounded-lg border border-border-color">
                                     <p className="font-semibold text-text-primary">{task.task_name}</p>
                                     <p className="text-xs text-text-secondary">{task.task_description}</p>
                                 </div>
                             ))}
                         </div>
                     )}
                     <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-border-color">
                        <Button onClick={() => setIsTaskModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleConfirmTasks} disabled={isGenerating || generatedTasks.length === 0}>
                            <Check size={16} className="ms-2"/>
                            تأكيد وإضافة المهام
                        </Button>
                    </div>
                 </div>
            </Modal>
        </Card>
    );
};