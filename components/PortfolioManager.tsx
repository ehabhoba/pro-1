

import React, { useState, useMemo, useRef } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Portfolio, Service, AppData } from '../types';
import { Plus, Edit, Trash2, Image as ImageIcon, UploadCloud, Loader } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface PortfolioManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

export const PortfolioManager: React.FC<PortfolioManagerProps> = ({ appData, onDataChange, addNotification }) => {
    const { portfolio, services } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Partial<Portfolio> | null>(null);
    const [uploadingFile, setUploadingFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setUploadingFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
                setEditingItem(prev => ({...prev, image_url: reader.result as string}));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleAdd = () => {
        setEditingItem({ title: '', description: '' });
        setUploadingFile(null);
        setImagePreview(null);
        setIsModalOpen(true);
    };

    const handleEdit = (item: Portfolio) => {
        setEditingItem({ ...item });
        setUploadingFile(null);
        setImagePreview(item.image_url);
        setIsModalOpen(true);
    };

    const handleDelete = async (item: Portfolio) => {
        if (window.confirm('هل أنت متأكد من حذف هذا العنصر؟')) {
            try {
                const filePath = new URL(item.image_url).pathname.split('/storage/v1/object/public/')[1];
                const { error: storageError } = await supabase.storage.from('project_files').remove([filePath]);
                if (storageError && storageError.message !== 'The resource was not found') {
                    addNotification({ message: `خطأ في حذف الصورة من المخزن: ${storageError.message}`, type: 'error' });
                    // Do not return, still try to delete DB record
                }
            } catch (e) {
                console.warn("Could not parse or delete file from storage. It might be an old record or a placeholder.", e);
            }

            const { error: dbError } = await supabase.from('portfolio').delete().match({ id: item.id });
            if (dbError) {
                addNotification({ message: `خطأ في حذف السجل: ${dbError.message}`, type: 'error' });
            } else {
                addNotification({ message: `تم حذف العنصر بنجاح`, type: 'success' });
                onDataChange('portfolio');
            }
        }
    };

    const handleSave = async () => {
        if (!editingItem) return;
        setIsUploading(true);
        
        let imageUrl = editingItem.image_url || null;

        if (uploadingFile) {
            const filePath = `portfolio/${Date.now()}_${uploadingFile.name}`;
            const { error: uploadError } = await supabase.storage.from('project_files').upload(filePath, uploadingFile);
            
            if (uploadError) {
                addNotification({ message: `فشل رفع الصورة: ${uploadError.message}`, type: 'error' });
                setIsUploading(false);
                return;
            }
            
            const { data: publicUrlData } = supabase.storage.from('project_files').getPublicUrl(filePath);
            imageUrl = publicUrlData.publicUrl;
        }

        if (!imageUrl) {
             addNotification({ message: 'الرجاء رفع صورة للمشروع.', type: 'error' });
             setIsUploading(false);
             return;
        }

        // Exclude the joined 'services' object before saving
        const { services: joinedServices, ...itemData } = editingItem;
        const dataToSave = { ...itemData, image_url: imageUrl };

        const { error } = editingItem.id
            ? await supabase.from('portfolio').update(dataToSave).match({ id: editingItem.id })
            : await supabase.from('portfolio').insert(dataToSave).select();
        
        setIsUploading(false);
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ عنصر معرض الأعمال بنجاح.', type: 'success' });
            onDataChange('portfolio');
            setIsModalOpen(false);
            setEditingItem(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                    <ImageIcon className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة معرض الأعمال</h2>
                </div>
                <Button onClick={handleAdd}><Plus size={16} className="ms-2" /> إضافة عمل جديد</Button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 min-h-[200px]">
                {portfolio.map(item => (
                    <div key={item.id} className="bg-background rounded-lg border border-border-color group relative overflow-hidden">
                        <img src={item.image_url} alt={item.title || 'Portfolio Item'} className="w-full h-48 object-cover" />
                        <div className="p-4">
                            <h4 className="font-bold text-text-primary truncate">{item.title}</h4>
                            <p className="text-sm text-text-secondary">{item.services?.service_name || 'خدمة عامة'}</p>
                        </div>
                        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 p-1 rounded-lg">
                            <Button onClick={() => handleEdit(item)} size="sm" className="!p-2"><Edit size={14} /></Button>
                            <Button onClick={() => handleDelete(item)} size="sm" variant="danger" className="!p-2"><Trash2 size={14} /></Button>
                        </div>
                    </div>
                ))}
            </div>
             {portfolio.length === 0 && <p className="text-center p-8 text-text-secondary">لا توجد أعمال لعرضها. حاول إضافة عمل جديد.</p>}

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem?.id ? 'تعديل عمل' : 'إضافة عمل جديد'}>
                 <div className="space-y-4">
                    <Input placeholder="عنوان العمل" value={editingItem?.title || ''} onChange={e => setEditingItem({...editingItem, title: e.target.value})} />
                     <select value={editingItem?.service_id || ''} onChange={e => setEditingItem({...editingItem, service_id: e.target.value || null})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">ربط بخدمة (اختياري)...</option>
                        {services.map(s => <option key={s.id} value={s.id}>{s.service_name}</option>)}
                    </select>
                    <textarea placeholder="وصف العمل" value={editingItem?.description || ''} onChange={e => setEditingItem({...editingItem, description: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                    
                     <label className="w-full flex flex-col items-center px-4 py-6 bg-background text-blue rounded-lg shadow-lg tracking-wide uppercase border border-dashed border-border-color cursor-pointer hover:bg-container" onClick={() => fileInputRef.current?.click()}>
                        {imagePreview ? <img src={imagePreview} alt="Preview" className="max-h-40 rounded-lg"/> : <><UploadCloud className="w-8 h-8"/><span className="mt-2 text-base leading-normal">اختر صورة للعمل</span></>}
                        <input ref={fileInputRef} type='file' className="hidden" accept="image/*" onChange={handleFileChange}/>
                    </label>

                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave} disabled={isUploading}>
                            {isUploading && <Loader size={16} className="animate-spin ms-2" />}
                            {isUploading ? 'جاري الحفظ...' : 'حفظ'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};