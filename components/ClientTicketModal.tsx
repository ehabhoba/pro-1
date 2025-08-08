
import React, { useState } from 'react';
import { Modal } from './common/Modal';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { supabase } from '../services/supabaseClient';
import { User, Ticket } from '../types';
import { NotificationData } from './common/Notification';
import { Loader } from 'lucide-react';

interface ClientTicketModalProps {
    isOpen: boolean;
    onClose: () => void;
    client: User;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    onDataChange: (table: string) => void;
    createDbNotification: (message: string) => Promise<void>;
}

export const ClientTicketModal: React.FC<ClientTicketModalProps> = ({ isOpen, onClose, client, addNotification, onDataChange, createDbNotification }) => {
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<Ticket['priority']>('medium');
    const [isLoading, setIsLoading] = useState(false);
    
    const resetState = () => {
        setSubject('');
        setDescription('');
        setPriority('medium');
        onClose();
    };

    const handleSave = async () => {
        if (!subject || !description) {
            addNotification({ message: 'الرجاء ملء حقل الموضوع والوصف.', type: 'error' });
            return;
        }
        setIsLoading(true);

        const newTicket: Partial<Ticket> = {
            user_id: client.id,
            subject,
            description,
            priority,
            status: 'open',
        };

        const { error } = await supabase.from('tickets').insert(newTicket);
        
        setIsLoading(false);
        if (error) {
            addNotification({ message: `خطأ في فتح التذكرة: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم فتح التذكرة بنجاح، سيتم التواصل معك قريباً.', type: 'success' });
            await createDbNotification(`تذكرة دعم جديدة من العميل "${client.name}" بعنوان: ${subject}`);
            onDataChange('tickets');
            resetState();
        }
    };
    
    return (
        <Modal isOpen={isOpen} onClose={resetState} title="فتح تذكرة دعم جديدة">
            <div className="space-y-4">
                <Input placeholder="موضوع التذكرة (مثال: استفسار عن تصميم)" value={subject} onChange={e => setSubject(e.target.value)} />
                <textarea placeholder="اشرح المشكلة أو الاستفسار بالتفصيل..." value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-32 resize-none" />
                <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">الأهمية</label>
                    <select value={priority} onChange={e => setPriority(e.target.value as Ticket['priority'])} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="low">عادية</option>
                        <option value="medium">متوسطة</option>
                        <option value="high">عالية</option>
                        <option value="urgent">عاجلة</option>
                    </select>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                    <Button onClick={resetState} variant="secondary">إلغاء</Button>
                    <Button onClick={handleSave} disabled={isLoading}>
                        {isLoading && <Loader size={16} className="animate-spin ms-2" />}
                        {isLoading ? 'جاري الإرسال...' : 'إرسال التذكرة'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
