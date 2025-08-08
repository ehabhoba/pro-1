

import React, { useState, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { ProjectFile, Order, AppData } from '../types';
import { Plus, Trash2, File, UploadCloud, Download, Image, Video, FileText, Loader } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface FileManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

const FileTypeIcons: { [key: string]: React.ReactNode } = {
    'image/': <Image size={24} className="text-teal-400" />,
    'video/': <Video size={24} className="text-rose-400" />,
    'application/pdf': <FileText size={24} className="text-red-500" />,
    'default': <File size={24} className="text-gray-400" />,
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


export const FileManager: React.FC<FileManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { files, orders } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [uploadingFile, setUploadingFile] = useState<File | null>(null);
    const [selectedOrder, setSelectedOrder] = useState<string>('');
    const [description, setDescription] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    
    const filteredFiles = useMemo(() => {
        if (!searchTerm) {
            return files;
        }
        const lowerCaseSearch = searchTerm.toLowerCase();
        return files.filter(file =>
            file.file_name?.toLowerCase().includes(lowerCaseSearch) ||
            file.description?.toLowerCase().includes(lowerCaseSearch)
        );
    }, [files, searchTerm]);


    const handleAdd = () => {
        setSelectedOrder(orders[0]?.id || '');
        setIsModalOpen(true);
    };

    const handleDelete = async (file: ProjectFile) => {
        if (window.confirm('هل أنت متأكد من حذف هذا الملف؟')) {
            // Delete from storage
            const filePath = new URL(file.file_url).pathname.split('/storage/v1/object/public/')[1];
            const { error: storageError } = await supabase.storage.from('project_files').remove([filePath]);
             if (storageError) {
                addNotification({ message: `خطأ في حذف الملف من المخزن: ${storageError.message}`, type: 'error' });
                return;
            }
            // Delete from database
            const { error: dbError } = await supabase.from('project_files').delete().match({ id: file.id });
            if (dbError) {
                addNotification({ message: `خطأ في حذف سجل الملف: ${dbError.message}`, type: 'error' });
            } else {
                 addNotification({ message: `تم حذف الملف بنجاح`, type: 'success' });
                onDataChange('project_files');
            }
        }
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

        if (insertError) {
            addNotification({message: `فشل حفظ مرجع الملف: ${insertError.message}`, type: 'error'});
        } else {
            addNotification({message: 'تم رفع الملف بنجاح!', type: 'success'});
            onDataChange('project_files');
            setIsModalOpen(false);
            setUploadingFile(null);
            setSelectedOrder('');
            setDescription('');
        }

        setIsUploading(false);
    }


    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <File className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة ملفات المشاريع</h2>
                </div>
                <Button onClick={handleAdd} disabled={orders.length === 0}><UploadCloud size={16} className="ms-2" /> رفع ملف جديد</Button>
            </div>
            {files.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد ملفات لهذا العميل.</p>}
            
            <div className="min-h-[200px]">
                {filteredFiles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {filteredFiles.map(file => (
                            <div key={file.id} className="bg-background p-4 rounded-lg border border-border-color flex flex-col items-center text-center">
                                <div className="mb-3">{getFileIcon(file.file_type)}</div>
                                <p className="font-semibold text-text-primary text-sm break-all truncate w-full" title={file.file_name || 'ملف'}>{file.file_name || 'ملف'}</p>
                                <p className="text-xs text-text-secondary mt-1">طلب #{file.order_id.substring(0,8)}</p>
                                <p className="text-xs text-text-secondary mt-1">{file.description}</p>
                                <div className="flex gap-2 mt-4">
                                   <a href={file.file_url} target="_blank" rel="noopener noreferrer" className="p-2 bg-green-500/20 text-green-400 rounded-full hover:bg-green-500/30"><Download size={16}/></a>
                                   <button onClick={() => handleDelete(file)} className="p-2 bg-red-500/20 text-red-400 rounded-full hover:bg-red-500/30"><Trash2 size={16}/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-text-secondary p-8">لا توجد ملفات مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="رفع ملف جديد">
                <div className="space-y-4">
                    <select value={selectedOrder} onChange={e => setSelectedOrder(e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">اختر الطلب لربط الملف به...</option>
                        {orders.map(order => <option key={order.id} value={order.id}>{`طلب #${order.id.substring(0,8)}`}</option>)}
                    </select>
                    <Input type="text" placeholder="وصف قصير للملف" value={description} onChange={e => setDescription(e.target.value)} />
                    <div>
                         <label className="w-full flex flex-col items-center px-4 py-6 bg-background text-blue rounded-lg shadow-lg tracking-wide uppercase border border-dashed border-border-color cursor-pointer hover:bg-container">
                            <UploadCloud className="w-8 h-8"/>
                            <span className="mt-2 text-base leading-normal">{uploadingFile ? uploadingFile.name : "اختر ملف"}</span>
                            <input type='file' className="hidden" onChange={(e) => setUploadingFile(e.target.files ? e.target.files[0] : null)}/>
                        </label>
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleUpload} disabled={isUploading}>
                            {isUploading && <Loader size={16} className="animate-spin ms-2" />}
                            {isUploading ? 'جاري الرفع...' : 'رفع وحفظ'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};