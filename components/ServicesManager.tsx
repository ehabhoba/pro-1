
import React, { useState, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Service, AppData } from '../types';
import { Plus, Edit, Trash2, Library } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface ServicesManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

export const ServicesManager: React.FC<ServicesManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { services } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Partial<Service> | null>(null);

    const filteredServices = useMemo(() => {
        if (!searchTerm) {
            return services;
        }
        const lowerCaseSearch = searchTerm.toLowerCase();
        return services.filter(service =>
            service.service_name.toLowerCase().includes(lowerCaseSearch) ||
            service.description?.toLowerCase().includes(lowerCaseSearch)
        );
    }, [services, searchTerm]);

    const handleEdit = (service: Service) => {
        setEditingService({ ...service });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingService({ service_name: '', base_price: 0, is_active: true, description: '' });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الخدمة؟ قد يؤثر هذا على الطلبات والفواتير المرتبطة بها.')) {
            const { error } = await supabase.from('services').delete().match({ id });
            if (error) {
                addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            } else {
                 addNotification({ message: 'تم حذف الخدمة بنجاح', type: 'success' });
                onDataChange('services');
            }
        }
    };

    const handleSave = async () => {
        if (!editingService || !editingService.service_name) {
            addNotification({ message: 'اسم الخدمة مطلوب', type: 'error' });
            return;
        }
        const { id, ...serviceData } = editingService;

        const { error } = id
            ? await supabase.from('services').update(serviceData).match({ id })
            : await supabase.from('services').insert(serviceData).select();
        
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ الخدمة بنجاح', type: 'success' });
            onDataChange('services');
            setIsModalOpen(false);
            setEditingService(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                    <Library className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة الخدمات</h2>
                </div>
                <Button onClick={handleAdd}><Plus size={16} className="ms-2" /> إضافة خدمة جديدة</Button>
            </div>
            <div className="min-h-[200px]">
                {filteredServices.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-6 py-3">اسم الخدمة</th>
                                    <th className="px-6 py-3">السعر الأساسي</th>
                                    <th className="px-6 py-3">الحالة</th>
                                    <th className="px-6 py-3">الوصف</th>
                                    <th className="px-6 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredServices.map(service => (
                                    <tr key={service.id} className="border-b border-border-color hover:bg-container">
                                        <td className="px-6 py-4 font-semibold text-text-primary">{service.service_name}</td>
                                        <td className="px-6 py-4">ج.م {service.base_price.toLocaleString()}</td>
                                        <td className="px-6 py-4">
                                             <span className={`px-2 py-1 text-xs rounded-full ${service.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                                {service.is_active ? 'نشطة' : 'غير نشطة'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 max-w-sm truncate" title={service.description || ''}>{service.description}</td>
                                        <td className="px-6 py-4 flex gap-2">
                                            <button onClick={() => handleEdit(service)} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                            <button onClick={() => handleDelete(service.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center p-8 text-text-secondary">لا توجد خدمات حالياً أو مطابقة للبحث. حاول إضافة خدمة جديدة.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingService?.id ? 'تعديل خدمة' : 'إضافة خدمة جديدة'}>
                <div className="space-y-4">
                    <Input placeholder="اسم الخدمة" value={editingService?.service_name || ''} onChange={e => setEditingService({...editingService, service_name: e.target.value})} />
                    <Input type="number" placeholder="السعر الأساسي" value={editingService?.base_price || ''} onChange={e => setEditingService({...editingService, base_price: Number(e.target.value)})} />
                    <textarea placeholder="وصف الخدمة" value={editingService?.description || ''} onChange={e => setEditingService({...editingService, description: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                    <div className="flex items-center">
                        <input type="checkbox" id="is_active_service" checked={editingService?.is_active ?? true} onChange={e => setEditingService({...editingService, is_active: e.target.checked})} className="w-4 h-4 text-primary-600 bg-gray-700 border-gray-600 rounded focus:ring-primary-600" />
                        <label htmlFor="is_active_service" className="ms-2 text-sm font-medium text-text-primary">خدمة نشطة</label>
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
