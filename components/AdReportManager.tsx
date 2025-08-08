

import React, { useState, useMemo, useRef, useCallback } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Report, User, Order, AppData } from '../types';
import { Plus, Trash2, PieChart, UploadCloud, Loader, FileScan, Link2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';
import { analyzeAdReportImage } from '../services/geminiService';

interface AdReportManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

export const AdReportManager: React.FC<AdReportManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { reports, users, orders } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingReport, setEditingReport] = useState<Partial<Report> | null>(null);
    const [uploadingFile, setUploadingFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const filteredReports = useMemo(() => {
        if (!searchTerm) return reports;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return reports.filter(report =>
            (report.title || '').toLowerCase().includes(lowerCaseSearch) ||
            (report.analysis_text || '').toLowerCase().includes(lowerCaseSearch)
        );
    }, [reports, searchTerm]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setUploadingFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleAnalyzeImage = useCallback(async () => {
        if (!imagePreview) {
            addNotification({message: "الرجاء اختيار صورة أولاً", type: 'error'});
            return;
        }
        setIsAnalyzing(true);
        try {
            const base64Image = imagePreview.split(',')[1];
            const analysisResult = await analyzeAdReportImage(base64Image);
            setEditingReport(prev => ({ ...prev, ...analysisResult }));
            addNotification({message: "تم تحليل الصورة بنجاح!", type: 'success'});
        } catch (error: any) {
            addNotification({message: `فشل تحليل الصورة: ${error.message}`, type: 'error'});
        } finally {
            setIsAnalyzing(false);
        }
    }, [imagePreview, addNotification]);

    const handleAdd = () => {
        const firstAdmin = users.find(u => u.role === 'admin');
        setEditingReport({ order_id: orders[0]?.id || '', created_by: firstAdmin?.id || '' });
        setUploadingFile(null);
        setImagePreview(null);
        setIsModalOpen(true);
    };

    const handleDelete = async (report: Report) => {
        if (window.confirm('هل أنت متأكد من حذف هذا التقرير؟')) {
            // Delete image from storage if it exists
            if (report.image_url) {
                 try {
                    const filePath = new URL(report.image_url).pathname.split('/storage/v1/object/public/')[1];
                    await supabase.storage.from('project_files').remove([filePath]);
                } catch (e) {
                    console.warn("Could not delete file from storage, it might not exist or URL is invalid.", e);
                }
            }
            // Delete from database
            const { error: dbError } = await supabase.from('reports').delete().match({ id: report.id });
            if (dbError) {
                addNotification({ message: `خطأ في حذف سجل التقرير: ${dbError.message}`, type: 'error' });
            } else {
                 addNotification({ message: `تم حذف التقرير بنجاح`, type: 'success' });
                onDataChange('reports');
            }
        }
    };

    const handleSave = async () => {
        if (!editingReport || !editingReport.order_id || !editingReport.created_by) {
            addNotification({ message: "يجب ربط التقرير بطلب.", type: 'error' });
            return;
        }
        
        let imageUrl = editingReport.image_url || null;

        if(uploadingFile) {
            const filePath = `reports/${editingReport.order_id}/${Date.now()}_${uploadingFile.name}`;
            const { error: uploadError } = await supabase.storage.from('project_files').upload(filePath, uploadingFile);
            if(uploadError) {
                addNotification({message: `فشل رفع الصورة: ${uploadError.message}`, type: 'error'});
                return;
            }
            const { data: publicUrlData } = supabase.storage.from('project_files').getPublicUrl(filePath);
            imageUrl = publicUrlData.publicUrl;
        }

        const reportData = { ...editingReport, image_url: imageUrl };
        
        const { error } = await supabase.from('reports').upsert(reportData);
        
        if (error) addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        else {
            addNotification({ message: 'تم حفظ التقرير بنجاح', type: 'success' });
            onDataChange('reports');
            setIsModalOpen(false);
            setEditingReport(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                 <div className="flex items-center gap-2">
                    <PieChart className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">تقارير الأداء (AI)</h2>
                </div>
                <Button onClick={handleAdd} disabled={orders.length === 0}><Plus size={16} className="ms-2" /> إضافة تقرير جديد</Button>
            </div>
            {reports.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد تقارير لهذا العميل.</p>}
            
            <div className="min-h-[200px]">
                {filteredReports.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredReports.map(report => (
                            <div key={report.id} className="bg-background rounded-lg border border-border-color flex flex-col">
                                {report.image_url && <img src={report.image_url} alt={report.title || 'Report'} className="w-full h-40 object-contain bg-black" />}
                                <div className="p-4 flex-grow flex flex-col">
                                    <h4 className="font-bold text-text-primary truncate">{report.title || 'تقرير بدون عنوان'}</h4>
                                    <p className="text-xs text-text-secondary">طلب #{report.order_id.substring(0, 8)}</p>
                                    <p className="text-sm text-text-secondary mt-2 flex-grow">{report.analysis_text || 'لا يوجد تحليل نصي.'}</p>
                                    <div className="mt-4 flex justify-end">
                                        <Button onClick={() => handleDelete(report)} variant="danger" size="sm" className="!p-2" title="حذف التقرير">
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-text-secondary p-8">لا توجد تقارير مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="إضافة تقرير أداء جديد">
                <div className="space-y-4">
                    <div className="flex gap-2 items-center">
                        <select value={editingReport?.order_id || ''} onChange={e => setEditingReport({...editingReport, order_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                            <option value="">ربط بطلب...</option>
                            {orders.map(order => <option key={order.id} value={order.id}>{`طلب #${order.id.substring(0,8)}`}</option>)}
                        </select>
                        <Button variant="secondary" onClick={() => fileInputRef.current?.click()}><UploadCloud size={16} /></Button>
                        <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                    </div>

                    {imagePreview && (
                        <div className="relative">
                            <img src={imagePreview} alt="Preview" className="rounded-lg max-h-60 mx-auto" />
                            <Button onClick={handleAnalyzeImage} disabled={isAnalyzing} className="absolute top-2 right-2">
                                {isAnalyzing ? <Loader size={16} className="animate-spin" /> : <FileScan size={16} />}
                                <span className="me-2">{isAnalyzing ? 'جاري التحليل...' : 'تحليل الصورة'}</span>
                            </Button>
                        </div>
                    )}

                    <Input placeholder="عنوان التقرير (سيتم إنشاؤه تلقائياً)" value={editingReport?.title || ''} onChange={e => setEditingReport({...editingReport, title: e.target.value})} />
                    <textarea placeholder="التحليل النصي (سيتم إنشاؤه تلقائياً)" value={editingReport?.analysis_text || ''} onChange={e => setEditingReport({...editingReport, analysis_text: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                    
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave} disabled={isAnalyzing}>حفظ التقرير</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};