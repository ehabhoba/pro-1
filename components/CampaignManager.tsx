
import React, { useState, useCallback, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Campaign, Order, AppData } from '../types';
import { Plus, Edit, Trash2, Target, Lightbulb, Loader, Facebook, Instagram, Youtube, Linkedin, MessageCircle, Globe } from 'lucide-react';
import { generateSimpleTextResponse } from '../services/geminiService';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface CampaignManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

const PlatformIcons: { [key: string]: React.ReactNode } = {
    Facebook: <Facebook size={18} className="text-blue-500" />,
    Instagram: <Instagram size={18} className="text-pink-500" />,
    Google: <Globe size={18} className="text-green-500" />,
    TikTok: <MessageCircle size={18} className="text-white" />,
    YouTube: <Youtube size={18} className="text-red-500" />,
    LinkedIn: <Linkedin size={18} className="text-blue-700" />,
};


export const CampaignManager: React.FC<CampaignManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { campaigns, orders } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCampaign, setEditingCampaign] = useState<Partial<Campaign> | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const filteredCampaigns = useMemo(() => {
        if (!searchTerm) {
            return campaigns;
        }
        const lowerCaseSearch = searchTerm.toLowerCase();
        return campaigns.filter(campaign =>
            campaign.platform.toLowerCase().includes(lowerCaseSearch) ||
            campaign.goals?.toLowerCase().includes(lowerCaseSearch)
        );
    }, [campaigns, searchTerm]);

    const handleEdit = (campaign: Campaign) => {
        setEditingCampaign({ ...campaign });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingCampaign({ status: 'draft', platform: 'Facebook', budget: 0, order_id: orders[0]?.id || '' });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الحملة؟')) {
            const { error } = await supabase.from('campaigns').delete().match({ id });
            if (error) {
                addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            } else {
                addNotification({ message: 'تم حذف الحملة بنجاح.', type: 'success' });
                onDataChange('campaigns');
            }
        }
    };

    const handleSave = async () => {
        if (!editingCampaign) return;
        const { id, ...campaignData } = editingCampaign;
        
        if (!campaignData.order_id) {
            addNotification({message: "يجب ربط الحملة بطلب.", type: 'error'});
            return;
        }

        const { error } = id
            ? await supabase.from('campaigns').update(campaignData).match({ id })
            : await supabase.from('campaigns').insert(campaignData);
        
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ الحملة بنجاح.', type: 'success' });
            onDataChange('campaigns');
            setIsModalOpen(false);
            setEditingCampaign(null);
        }
    };

    const handleGenerateGoals = useCallback(async () => {
        if (!editingCampaign) return;
        setIsGenerating(true);
        const prompt = `اقتراح هدف تسويقي ذكي (SMART goal) لحملة إعلانية على منصة ${editingCampaign.platform || 'Facebook'} بميزانية تقريبية ${editingCampaign.budget || 500} جنيه.`;
        const systemInstruction = 'أنت خبير في وضع استراتيجيات الحملات الإعلانية الرقمية.';
        const generatedGoals = await generateSimpleTextResponse(prompt, systemInstruction);
        setEditingCampaign(prev => ({ ...prev, goals: generatedGoals }));
        setIsGenerating(false);
    }, [editingCampaign]);
    
    const getStatusClass = (status: Campaign['status']) => {
        switch(status) {
            case 'active': return 'bg-green-500/20 text-green-400';
            case 'paused': return 'bg-yellow-500/20 text-yellow-400';
            case 'completed': return 'bg-blue-500/20 text-blue-400';
            case 'draft': return 'bg-gray-500/20 text-gray-400';
            default: return 'bg-gray-500/20 text-gray-400';
        }
    }


    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <Target className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة الحملات الإعلانية</h2>
                </div>
                <Button onClick={handleAdd} disabled={orders.length === 0}><Plus size={16} className="ms-2" /> إنشاء حملة جديدة</Button>
            </div>
            {campaigns.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد حملات لهذا العميل.</p>}
            
            <div className="min-h-[200px]">
                {filteredCampaigns.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-6 py-3">المنصة</th>
                                    <th className="px-6 py-3">الميزانية</th>
                                    <th className="px-6 py-3">الحالة</th>
                                    <th className="px-6 py-3">الأهداف</th>
                                    <th className="px-6 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCampaigns.map(campaign => (
                                    <tr key={campaign.id} className="border-b border-border-color hover:bg-container">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                {PlatformIcons[campaign.platform] || <Target size={18} />}
                                                <span>{campaign.platform}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">ج.م {campaign.budget}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(campaign.status)}`}>
                                                {campaign.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 max-w-xs truncate">{campaign.goals}</td>
                                        <td className="px-6 py-4 flex gap-2">
                                            <button onClick={() => handleEdit(campaign)} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                            <button onClick={() => handleDelete(campaign.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                     <p className="text-center text-text-secondary p-8">لا توجد حملات مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCampaign?.id ? 'تعديل الحملة' : 'إنشاء حملة جديدة'}>
                <div className="space-y-4">
                     <select value={editingCampaign?.order_id || ''} onChange={e => setEditingCampaign({...editingCampaign, order_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">اختر الطلب المرتبط بالحملة...</option>
                        {orders.map(order => <option key={order.id} value={order.id}>{`طلب #${order.id.substring(0,8)} - ${order.notes || 'بدون ملاحظات'}`}</option>)}
                    </select>
                    <select value={editingCampaign?.platform || ''} onChange={e => setEditingCampaign({...editingCampaign, platform: e.target.value as Campaign['platform']})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option>Facebook</option>
                        <option>Instagram</option>
                        <option>Google</option>
                        <option>TikTok</option>
                        <option>YouTube</option>
                        <option>LinkedIn</option>
                    </select>
                    <Input type="number" placeholder="الميزانية" value={editingCampaign?.budget || ''} onChange={e => setEditingCampaign({...editingCampaign, budget: Number(e.target.value)})} />
                    <div className="relative">
                       <textarea placeholder="أهداف الحملة" value={editingCampaign?.goals || ''} onChange={e => setEditingCampaign({...editingCampaign, goals: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                        <Button variant="secondary" size="sm" className="!absolute bottom-2 left-2 !p-2" onClick={handleGenerateGoals} disabled={isGenerating}>
                            {isGenerating ? <Loader size={14} className="animate-spin" /> : <Lightbulb size={14} />}
                            <span className="sr-only">اقتراح هدف</span>
                        </Button>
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
