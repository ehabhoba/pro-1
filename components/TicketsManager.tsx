

import React, { useState, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Ticket, User, AppData } from '../types';
import { Plus, Edit, Trash2, Ticket as TicketIcon } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface TicketsManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

export const TicketsManager: React.FC<TicketsManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { tickets, users } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTicket, setEditingTicket] = useState<Partial<Ticket> | null>(null);

    const filteredTickets = useMemo(() => {
        if (!searchTerm) {
            return tickets;
        }
        const lowerCaseSearch = searchTerm.toLowerCase();
        return tickets.filter(ticket =>
            ticket.subject.toLowerCase().includes(lowerCaseSearch) ||
            ticket.description.toLowerCase().includes(lowerCaseSearch)
        );
    }, [tickets, searchTerm]);

    const handleEdit = (ticket: Ticket) => {
        setEditingTicket({ ...ticket });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        const selectedClientId = users.find(u => u.name === (document.querySelector('select')?.value || ''))?.id;
        setEditingTicket({ status: 'open', priority: 'low', user_id: selectedClientId || undefined });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه التذكرة؟')) {
            const { error } = await supabase.from('tickets').delete().match({ id });
            if (error) {
                addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            } else {
                 addNotification({ message: 'تم حذف التذكرة بنجاح', type: 'success' });
                onDataChange('tickets');
            }
        }
    };

    const handleSave = async () => {
        if (!editingTicket) return;
        const { id, ...ticketData } = editingTicket;

        const { error } = id
            ? await supabase.from('tickets').update(ticketData).match({ id })
            : await supabase.from('tickets').insert(ticketData).select();
        
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ التذكرة بنجاح', type: 'success' });
            onDataChange('tickets');
            setIsModalOpen(false);
            setEditingTicket(null);
        }
    };

     const getStatusClass = (status: Ticket['status']) => {
        switch(status) {
            case 'open': return 'bg-blue-500/20 text-blue-400';
            case 'in_progress': return 'bg-yellow-500/20 text-yellow-400';
            case 'closed': return 'bg-gray-500/20 text-gray-400';
            case 'resolved': return 'bg-green-500/20 text-green-400';
            default: return 'bg-gray-500/20 text-gray-400';
        }
    };
    
    const getPriorityClass = (priority: Ticket['priority']) => {
         switch(priority) {
            case 'low': return 'text-gray-400';
            case 'medium': return 'text-yellow-400';
            case 'high': return 'text-orange-400';
            case 'urgent': return 'text-red-500';
            default: return 'text-gray-400';
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <TicketIcon className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة تذاكر الدعم</h2>
                </div>
                <Button onClick={handleAdd}><Plus size={16} className="ms-2" /> فتح تذكرة جديدة</Button>
            </div>
             <div className="min-h-[200px]">
                {filteredTickets.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-6 py-3">الموضوع</th>
                                    <th className="px-6 py-3">العميل</th>
                                    <th className="px-6 py-3">الحالة</th>
                                    <th className="px-6 py-3">الأولوية</th>
                                    <th className="px-6 py-3">تاريخ الإنشاء</th>
                                    <th className="px-6 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredTickets.map(ticket => (
                                    <tr key={ticket.id} className="border-b border-border-color hover:bg-container">
                                        <td className="px-6 py-4 font-semibold text-text-primary">{ticket.subject}</td>
                                        <td className="px-6 py-4">{users.find(u => u.id === ticket.user_id)?.name || 'غير محدد'}</td>
                                        <td className="px-6 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(ticket.status)}`}>{ticket.status}</span></td>
                                        <td className={`px-6 py-4 font-bold ${getPriorityClass(ticket.priority)}`}>{ticket.priority}</td>
                                        <td className="px-6 py-4">{new Date(ticket.created_at).toLocaleDateString('ar-EG')}</td>
                                        <td className="px-6 py-4 flex gap-2">
                                            <button onClick={() => handleEdit(ticket)} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                            <button onClick={() => handleDelete(ticket.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center p-8 text-text-secondary">لا توجد تذاكر حالياً أو مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingTicket?.id ? 'تعديل تذكرة' : 'فتح تذكرة جديدة'}>
                <div className="space-y-4">
                     <select value={editingTicket?.user_id || ''} onChange={e => setEditingTicket({...editingTicket, user_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">اختر العميل (اختياري)...</option>
                        {users.filter(u => u.role === 'client').map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                    <Input placeholder="عنوان التذكرة" value={editingTicket?.subject || ''} onChange={e => setEditingTicket({...editingTicket, subject: e.target.value})} />
                    <textarea placeholder="وصف المشكلة" value={editingTicket?.description || ''} onChange={e => setEditingTicket({...editingTicket, description: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                     <div className="grid grid-cols-2 gap-4">
                        <select value={editingTicket?.status || 'open'} onChange={e => setEditingTicket({...editingTicket, status: e.target.value as Ticket['status']})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                            <option value="open">مفتوحة</option><option value="in_progress">قيد المعالجة</option><option value="resolved">تم حلها</option><option value="closed">مغلقة</option>
                        </select>
                         <select value={editingTicket?.priority || 'low'} onChange={e => setEditingTicket({...editingTicket, priority: e.target.value as Ticket['priority']})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                            <option value="low">منخفضة</option><option value="medium">متوسطة</option><option value="high">عالية</option><option value="urgent">عاجلة</option>
                        </select>
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};