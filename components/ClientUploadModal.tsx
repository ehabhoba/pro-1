
import React, { useState } from 'react';
import { Modal } from './common/Modal';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { supabase } from '../services/supabaseClient';
import { User, Order } from '../types';
import { NotificationData } from './common/Notification';
import { Loader, UploadCloud } from 'lucide-react';

interface ClientUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    client: User;
    orders: Order[];
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    onDataChange: (table: string) => void;
    createDbNotification: (message: string) => Promise<void>;
}

export const ClientUploadModal: React.FC<ClientUploadModalProps> = ({ isOpen, onClose, client, orders, addNotification, onDataChange, createDbNotification }) => {
    const [uploadingFile, setUploadingFile] = useState<File | null>(null);
    const [selectedOrder, setSelectedOrder] = useState<string>('');
    const [description, setDescription] = useState('');
    const [isUploading, setIsUploading] = useState(false);

    const activeOrders = orders.filter(o => o.status === 'in_progress' || o.status === 'pending');
    
    const resetState = () => {
        setUploadingFile(null);
        setSelectedOrder('');
        setDescription('');
        onClose();
    };

    const handleUpload = async () => {
        if (!uploadingFile || !selectedOrder) {
            addNotification({message: 'الرجاء اختيار طلب وملف للرفع.', type: 'error'});
            return;
        }

        setIsUploading(true);
        
        const fileName = `${selectedOrder}/${Date.now()}_${uploadingFile.name}`;

        const { error: uploadError } = await supabase.storage
            .from('project_files')
            .upload(fileName, uploadingFile);

        if (uploadError) {
            addNotification({message: `خطأ في رفع الملف: ${uploadError.message}`, type: 'error'});
            setIsUploading(false);
            return;
        }
        
        const { data: publicUrlData } = supabase.storage.from('project_files').getPublicUrl(fileName);

        const { error: insertError } = await supabase.from('project_files').insert({
            order_id: selectedOrder,
            file_url: publicUrlData.publicUrl,
            file_name: uploadingFile.name,
            file_type: uploadingFile.type,
            description: description,
        });

        setIsUploading(false);
        if (insertError) {
            addNotification({message: `فشل حفظ مرجع الملف: ${insertError.message}`, type: 'error'});
        } else {
            addNotification({message: 'تم رفع الملف بنجاح!', type: 'success'});
            await createDbNotification(`قام العميل "${client.name}" برفع ملف جديد: ${uploadingFile.name}`);
            onDataChange('project_files');
            resetState();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={resetState} title="رفع ملف جديد لمشروع">
            <div className="space-y-4">
                <select value={selectedOrder} onChange={e => setSelectedOrder(e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="">اختر الطلب لربط الملف به...</option>
                    {activeOrders.map(order => <option key={order.id} value={order.id}>{`طلب #${order.id.substring(0,8)}`}</option>)}
                </select>
                {activeOrders.length === 0 && <p className="text-xs text-yellow-400">لا توجد طلبات نشطة حالياً لرفع ملفات لها.</p>}
                
                <Input type="text" placeholder="وصف قصير للملف (اختياري)" value={description} onChange={e => setDescription(e.target.value)} />
                
                <div>
                     <label className="w-full flex flex-col items-center px-4 py-6 bg-background text-blue rounded-lg shadow-lg tracking-wide uppercase border border-dashed border-border-color cursor-pointer hover:bg-container">
                        <UploadCloud className="w-8 h-8"/>
                        <span className="mt-2 text-base leading-normal">{uploadingFile ? uploadingFile.name : "اختر ملف"}</span>
                        <input type='file' className="hidden" onChange={(e) => setUploadingFile(e.target.files ? e.target.files[0] : null)}/>
                    </label>
                </div>
                
                <div className="flex justify-end gap-2 mt-6">
                    <Button onClick={resetState} variant="secondary">إلغاء</Button>
                    <Button onClick={handleUpload} disabled={isUploading || !selectedOrder || !uploadingFile}>
                        {isUploading && <Loader size={16} className="animate-spin ms-2" />}
                        {isUploading ? 'جاري الرفع...' : 'رفع وحفظ'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
