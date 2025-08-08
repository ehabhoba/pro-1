
import React, { useState, useMemo, useCallback } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { ScheduledPost, Campaign, AppData } from '../types';
import { Plus, Edit, Trash2, CalendarClock, Bot, Loader } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';
import { generateSimpleTextResponse } from '../services/geminiService';

interface ScheduledPostsManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

export const ScheduledPostsManager: React.FC<ScheduledPostsManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { scheduledPosts, campaigns } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<Partial<ScheduledPost> | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const filteredPosts = useMemo(() => {
        if (!searchTerm) return scheduledPosts;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return scheduledPosts.filter(post =>
            post.content_text?.toLowerCase().includes(lowerCaseSearch) ||
            post.post_platform.toLowerCase().includes(lowerCaseSearch)
        );
    }, [scheduledPosts, searchTerm]);

    const handleEdit = (post: ScheduledPost) => {
        const scheduleDateTime = new Date(post.schedule_time).toISOString().substring(0, 16);
        setEditingPost({ ...post, schedule_time: scheduleDateTime });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        const defaultScheduleTime = new Date(Date.now() + 3600 * 1000).toISOString().substring(0, 16);
        setEditingPost({ status: 'draft', post_platform: 'Facebook', schedule_time: defaultScheduleTime, campaign_id: campaigns[0]?.id || null });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذا المنشور المجدول؟')) {
            const { error } = await supabase.from('scheduled_posts').delete().match({ id });
            if (error) addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            else {
                addNotification({ message: 'تم حذف المنشور بنجاح', type: 'success' });
                onDataChange('scheduled_posts');
            }
        }
    };

    const handleSave = async () => {
        if (!editingPost) return;
        const { id, ...postData } = editingPost;
        const { error } = id
            ? await supabase.from('scheduled_posts').update(postData).match({ id })
            : await supabase.from('scheduled_posts').insert(postData).select();
        
        if (error) addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        else {
            addNotification({ message: 'تم حفظ المنشور بنجاح', type: 'success' });
            onDataChange('scheduled_posts');
            setIsModalOpen(false);
            setEditingPost(null);
        }
    };

    const handleGenerateContent = useCallback(async () => {
        if (!editingPost) return;
        setIsGenerating(true);
        const campaign = campaigns.find(c => c.id === editingPost.campaign_id);
        const context = campaign ? `لحملة بعنوان "${campaign.platform}" تهدف إلى "${campaign.goals}"` : 'لمنشور عام';
        const prompt = `اكتب محتوى لمنشور على ${editingPost.post_platform || 'Facebook'}. ${context}.`;
        
        try {
            const generatedText = await generateSimpleTextResponse(prompt, "أنت خبير في كتابة محتوى السوشيال ميديا.");
            setEditingPost(prev => ({ ...prev, content_text: generatedText }));
        } catch (e: any) {
            addNotification({message: `فشل توليد المحتوى: ${e.message}`, type: 'error'});
        } finally {
            setIsGenerating(false);
        }
    }, [editingPost, campaigns, addNotification]);
    
    const getStatusClass = (status: ScheduledPost['status']) => {
        switch(status) {
            case 'scheduled': return 'bg-blue-500/20 text-blue-400';
            case 'posted': return 'bg-green-500/20 text-green-400';
            case 'draft': return 'bg-gray-500/20 text-gray-400';
            case 'failed': return 'bg-red-500/20 text-red-400';
            default: return 'bg-gray-500/20 text-gray-400';
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <CalendarClock className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة المنشورات المجدولة</h2>
                </div>
                <Button onClick={handleAdd} disabled={campaigns.length === 0}><Plus size={16} className="ms-2" /> جدولة منشور جديد</Button>
            </div>
             {scheduledPosts.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد منشورات مجدولة لهذا العميل.</p>}
             <div className="min-h-[200px]">
                 {filteredPosts.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-6 py-3">المحتوى</th>
                                    <th className="px-6 py-3">المنصة</th>
                                    <th className="px-6 py-3">الحملة</th>
                                    <th className="px-6 py-3">وقت النشر</th>
                                    <th className="px-6 py-3">الحالة</th>
                                    <th className="px-6 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPosts.map(post => (
                                    <tr key={post.id} className="border-b border-border-color hover:bg-container">
                                        <td className="px-6 py-4 max-w-sm truncate" title={post.content_text || ''}>{post.content_text}</td>
                                        <td className="px-6 py-4">{post.post_platform}</td>
                                        <td className="px-6 py-4">{campaigns.find(c => c.id === post.campaign_id)?.platform || 'N/A'}</td>
                                        <td className="px-6 py-4">{new Date(post.schedule_time).toLocaleString('ar-EG')}</td>
                                        <td className="px-6 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(post.status)}`}>{post.status}</span></td>
                                        <td className="px-6 py-4 flex gap-2">
                                            <button onClick={() => handleEdit(post)} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                            <button onClick={() => handleDelete(post.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                     <p className="text-center text-text-secondary p-8">لا توجد منشورات مجدولة مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingPost?.id ? 'تعديل منشور مجدول' : 'جدولة منشور جديد'}>
                <div className="space-y-4">
                    <select value={editingPost?.campaign_id || ''} onChange={e => setEditingPost({...editingPost, campaign_id: e.target.value || null})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">ربط بحملة (اختياري)...</option>
                        {campaigns.map(c => <option key={c.id} value={c.id}>{c.platform}</option>)}
                    </select>
                    <div className="relative">
                        <textarea placeholder="محتوى المنشور" value={editingPost?.content_text || ''} onChange={e => setEditingPost({...editingPost, content_text: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-32 resize-none" />
                        <Button variant="secondary" size="sm" className="!absolute bottom-2 left-2 !p-2" onClick={handleGenerateContent} disabled={isGenerating}>
                            {isGenerating ? <Loader size={14} className="animate-spin" /> : <Bot size={14} />}
                            <span className="sr-only">توليد محتوى</span>
                        </Button>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <select value={editingPost?.post_platform || 'Facebook'} onChange={e => setEditingPost({...editingPost, post_platform: e.target.value as any})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                            <option>Facebook</option><option>Instagram</option><option>LinkedIn</option><option>TikTok</option>
                        </select>
                         <select value={editingPost?.status || 'draft'} onChange={e => setEditingPost({...editingPost, status: e.target.value as any})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                            <option value="draft">مسودة</option><option value="scheduled">مجدول</option>
                        </select>
                    </div>
                    <div>
                         <label className="text-xs text-text-secondary">وقت الجدولة</label>
                        <Input type="datetime-local" value={editingPost?.schedule_time || ''} onChange={e => setEditingPost({...editingPost, schedule_time: e.target.value})} />
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ وجدولة</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};
