import React, { useState, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { FaqItem, AppData } from '../types';
import { Plus, Edit, Trash2, BookOpen } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface KnowledgeBaseManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

export const KnowledgeBaseManager: React.FC<KnowledgeBaseManagerProps> = ({ appData, onDataChange, addNotification }) => {
    const { faqItems } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Partial<FaqItem> | null>(null);

    const handleEdit = (item: FaqItem) => {
        setEditingItem({ ...item });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingItem({
            question: '',
            answer: '',
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذا السؤال؟')) {
            const { error } = await supabase.from('faq_items').delete().match({ id });
            if (error) {
                addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            } else {
                addNotification({ message: 'تم حذف السؤال بنجاح.', type: 'success' });
                onDataChange('faq_items');
            }
        }
    };

    const handleSave = async () => {
        if (!editingItem || !editingItem.question || !editingItem.answer) {
             addNotification({ message: 'الرجاء تعبئة حقلي السؤال والجواب.', type: 'error' });
            return;
        }

        const { id, ...itemData } = editingItem;

        const { error } = id
            ? await supabase.from('faq_items').update(itemData).match({ id })
            : await supabase.from('faq_items').insert(itemData);
        
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ السؤال بنجاح.', type: 'success' });
            onDataChange('faq_items');
            setIsModalOpen(false);
            setEditingItem(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <BookOpen className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة قاعدة المعرفة</h2>
                </div>
                <Button onClick={handleAdd}><Plus size={16} className="ms-2" /> إضافة سؤال جديد</Button>
            </div>
            <div className="min-h-[200px] space-y-2">
                {faqItems.length > 0 ? (
                    faqItems.map(item => (
                        <details key={item.id} className="bg-background rounded-lg border border-border-color">
                            <summary className="p-4 cursor-pointer flex justify-between items-center text-text-primary font-semibold">
                                {item.question}
                                <div className="flex items-center gap-4">
                                     <div className="flex gap-2">
                                        <button onClick={(e) => { e.stopPropagation(); handleEdit(item); }} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                        <button onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                                     </div>
                                </div>
                            </summary>
                            <div className="p-4 border-t border-border-color text-text-secondary">
                                <p className="whitespace-pre-wrap">{item.answer}</p>
                            </div>
                        </details>
                    ))
                ) : (
                    <p className="text-center p-8 text-text-secondary">لا توجد أسئلة في قاعدة المعرفة. حاول إضافة سؤال جديد.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem?.id ? 'تعديل سؤال' : 'إضافة سؤال جديد'}>
                {editingItem && <div className="space-y-4">
                    <Input placeholder="السؤال" value={editingItem.question || ''} onChange={e => setEditingItem({ ...editingItem, question: e.target.value })} />
                    <textarea placeholder="الإجابة" value={editingItem.answer || ''} onChange={e => setEditingItem({ ...editingItem, answer: e.target.value })} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-32 resize-none" />
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ</Button>
                    </div>
                </div>}
            </Modal>
        </Card>
    );
};