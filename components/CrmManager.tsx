import React, { useState, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { User, BusinessProfile, AppData } from '../types';
import { Plus, Edit, Trash2, Users, Briefcase, ExternalLink, MessageSquare, Phone, HeartPulse } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';
import { calculateClientHealth } from '../utils/crmUtils';
import { sendWhatsAppMessage } from '../services/whatsappService';
import { triggerSmsApi } from '../utils/smsService';


interface CrmManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
    setClientViewId: (id: string | null) => void;
    setDetailedClientId: (id: string | null) => void;
}

export const CrmManager: React.FC<CrmManagerProps> = ({ appData, onDataChange, addNotification, searchTerm, setClientViewId, setDetailedClientId }) => {
    const { users, orders, invoices, reviews, services } = appData;
    const [isUserModalOpen, setUserModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
    const [isMessageModalOpen, setMessageModalOpen] = useState(false);
    const [messageTarget, setMessageTarget] = useState<{ user: User, type: 'whatsapp' | 'sms' } | null>(null);
    const [messageText, setMessageText] = useState('');

    const filteredClients = useMemo(() => {
        const clientUsers = users.filter(u => u.role === 'client');
        if (!searchTerm) return clientUsers;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return clientUsers.filter(user =>
            user.name?.toLowerCase().includes(lowerCaseSearch) ||
            user.email?.toLowerCase().includes(lowerCaseSearch)
        );
    }, [users, searchTerm]);

    const handleEditUser = (user: User) => {
        setEditingUser({ ...user });
        setUserModalOpen(true);
    };

    const handleAddUser = () => {
        setEditingUser({ name: '', email: '', phone_number: '', is_active: true, role: 'client' });
        setUserModalOpen(true);
    };

    const handleDeleteUser = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذا العميل وجميع بياناته المرتبطة؟ هذا الإجراء لا يمكن التراجع عنه.')) {
            const { error } = await supabase.from('users').delete().match({ id });
            if (error) addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            else {
                addNotification({ message: 'تم حذف العميل بنجاح', type: 'success' });
                onDataChange('users');
            }
        }
    };

    const handleSaveUser = async () => {
        if (!editingUser) return;
        const { id, ...userData } = editingUser;
        const { error } = id
            ? await supabase.from('users').update(userData).match({ id })
            : await supabase.from('users').insert(userData).select();
        
        if (error) addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        else {
            addNotification({ message: 'تم حفظ العميل بنجاح', type: 'success' });
            onDataChange('users');
            setUserModalOpen(false);
            setEditingUser(null);
        }
    };
    
    const openMessageModal = (user: User, type: 'whatsapp' | 'sms') => {
        setMessageTarget({ user, type });
        setMessageText('');
        setMessageModalOpen(true);
    };

    const handleSendMessage = async () => {
        if (!messageTarget || !messageText) return;

        try {
            if (messageTarget.type === 'whatsapp') {
                if (!messageTarget.user.whatsapp_number) throw new Error("لا يوجد رقم واتساب للعميل.");
                await sendWhatsAppMessage(messageTarget.user.whatsapp_number, messageText);
            } else { // sms
                if (!messageTarget.user.phone_number) throw new Error("لا يوجد رقم هاتف للعميل.");
                await triggerSmsApi(messageTarget.user.phone_number, messageText);
            }
            addNotification({ message: `تم إرسال الرسالة إلى ${messageTarget.user.name} بنجاح.`, type: 'success' });
        } catch(e: any) {
            addNotification({ message: `فشل إرسال الرسالة: ${e.message}`, type: 'error' });
        } finally {
            setMessageModalOpen(false);
        }
    };
    
    const healthLevelConfig = {
        good: { color: 'bg-green-500', label: 'جيد' },
        average: { color: 'bg-yellow-500', label: 'متوسط' },
        poor: { color: 'bg-red-500', label: 'ضعيف' },
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                    <Users className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة علاقات العملاء (CRM)</h2>
                </div>
                <Button onClick={handleAddUser}><Plus size={16} className="ms-2" /> إضافة عميل جديد</Button>
            </div>
            
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-right text-text-secondary">
                    <thead className="text-xs text-text-primary uppercase bg-background">
                        <tr>
                            <th className="px-6 py-3">الاسم</th>
                            <th className="px-6 py-3">البريد الإلكتروني</th>
                            <th className="px-6 py-3">الهاتف</th>
                            <th className="px-6 py-3">مؤشر صحة العميل</th>
                            <th className="px-6 py-3">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredClients.map(user => {
                            const health = calculateClientHealth(
                                user,
                                orders.filter(o => o.user_id === user.id),
                                invoices.filter(i => i.user_id === user.id),
                                reviews.filter(r => r.user_id === user.id),
                                services
                            );
                            const healthConfig = healthLevelConfig[health.level];
                            return (
                                <tr key={user.id} className="border-b border-border-color hover:bg-container">
                                    <td className="px-6 py-4 font-semibold text-text-primary">{user.name}</td>
                                    <td className="px-6 py-4">{user.email}</td>
                                    <td className="px-6 py-4" dir="ltr">{user.phone_number}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 group relative" title={health.summary}>
                                            <div className="w-20 bg-gray-700 rounded-full h-1.5"><div className={`${healthConfig.color} h-1.5 rounded-full`} style={{ width: `${health.score}%` }}></div></div>
                                            <span className="text-xs font-bold">{health.score.toFixed(0)}%</span>
                                             <HeartPulse size={16} className={healthConfig.color.replace('bg-', 'text-')}/>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 flex gap-1">
                                        <Button onClick={() => setDetailedClientId(user.id)} variant="secondary" size="sm" className="!p-2" title="عرض التفاصيل"><Briefcase size={14}/></Button>
                                        <Button onClick={() => setClientViewId(user.id)} variant="secondary" size="sm" className="!p-2" title="عرض بوابة العميل"><ExternalLink size={14}/></Button>
                                        <Button onClick={() => openMessageModal(user, 'whatsapp')} variant="secondary" size="sm" className="!p-2" title="إرسال واتساب"><MessageSquare size={14}/></Button>
                                        <Button onClick={() => openMessageModal(user, 'sms')} variant="secondary" size="sm" className="!p-2" title="إرسال SMS"><Phone size={14}/></Button>
                                        <Button onClick={() => handleEditUser(user)} variant="secondary" size="sm" className="!p-2" title="تعديل"><Edit size={14}/></Button>
                                        <Button onClick={() => handleDeleteUser(user.id)} variant="danger" size="sm" className="!p-2" title="حذف"><Trash2 size={14}/></Button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {filteredClients.length === 0 && <p className="text-center p-8 text-text-secondary">لا توجد نتائج مطابقة للبحث.</p>}

            <Modal isOpen={isUserModalOpen} onClose={() => setUserModalOpen(false)} title={editingUser?.id ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}>
                <div className="space-y-4">
                    <Input placeholder="الاسم" value={editingUser?.name || ''} onChange={e => setEditingUser({...editingUser, name: e.target.value})} />
                    <Input type="email" placeholder="البريد الإلكتروني" value={editingUser?.email || ''} onChange={e => setEditingUser({...editingUser, email: e.target.value})} />
                    <Input placeholder="رقم الهاتف" value={editingUser?.phone_number || ''} onChange={e => setEditingUser({...editingUser, phone_number: e.target.value})} />
                    <Input placeholder="رقم الواتساب" value={editingUser?.whatsapp_number || ''} onChange={e => setEditingUser({...editingUser, whatsapp_number: e.target.value})} />
                    <div className="flex items-center"><input type="checkbox" id="is_active" checked={editingUser?.is_active ?? true} onChange={e => setEditingUser({...editingUser, is_active: e.target.checked})} className="w-4 h-4 text-primary-600 bg-gray-700 border-gray-600 rounded focus:ring-primary-600" /><label htmlFor="is_active" className="ms-2 text-sm font-medium text-text-primary">عميل نشط</label></div>
                    <div className="flex justify-end gap-2 mt-6"><Button onClick={() => setUserModalOpen(false)} variant="secondary">إلغاء</Button><Button onClick={handleSaveUser}>حفظ</Button></div>
                </div>
            </Modal>
            
            <Modal isOpen={isMessageModalOpen} onClose={() => setMessageModalOpen(false)} title={`إرسال ${messageTarget?.type === 'whatsapp' ? 'WhatsApp' : 'SMS'} إلى ${messageTarget?.user.name}`}>
                <div className="space-y-4">
                    <textarea placeholder="اكتب رسالتك هنا..." value={messageText} onChange={e => setMessageText(e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-32 resize-none" />
                    <div className="flex justify-end gap-2 mt-6"><Button onClick={() => setMessageModalOpen(false)} variant="secondary">إلغاء</Button><Button onClick={handleSendMessage}>إرسال</Button></div>
                </div>
            </Modal>
        </Card>
    );
}