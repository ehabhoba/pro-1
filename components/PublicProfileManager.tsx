import React, { useState, useEffect, useCallback } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { AppData, PublicProfileSettings, Service, Portfolio, ClientReview } from '../types';
import { Globe, Eye, Save } from 'lucide-react';
import { NotificationData } from './common/Notification';

interface PublicProfileManagerProps {
    appData: AppData;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    setPublicView: (isPublic: boolean) => void;
}

const defaultSettings: PublicProfileSettings = {
    isEnabled: true,
    headline: "أهلاً بك في وكالتنا الإبداعية!",
    subheading: "نحن نقدم حلولاً مبتكرة في التصميم والتسويق الرقمي لمساعدتك على النمو.",
    featuredServices: [],
    featuredPortfolio: [],
    featuredReviews: [],
};

const ToggleSwitch = ({ enabled, onChange, label }: { enabled: boolean, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, label: string }) => (
    <label className="flex items-center cursor-pointer">
        <div className="relative">
            <input type="checkbox" className="sr-only" checked={enabled} onChange={onChange} />
            <div className="block bg-gray-600 w-14 h-8 rounded-full"></div>
            <div className="dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition"></div>
        </div>
        <div className="ms-3 text-text-primary font-medium">{label}</div>
    </label>
);

const FeatureItem = ({ item, isFeatured, onToggle }: { item: {id: string, name: string}, isFeatured: boolean, onToggle: (id: string) => void }) => {
    return (
        <div className={`p-3 rounded-lg flex justify-between items-center transition-colors ${isFeatured ? 'bg-primary-900/50 border-primary-700' : 'bg-background border-border-color'} border`}>
            <span className="text-sm text-text-primary">{item.name}</span>
            <button onClick={() => onToggle(item.id)} className={`px-3 py-1 text-xs rounded-full ${isFeatured ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'} text-white`}>
                {isFeatured ? 'إخفاء' : 'إظهار'}
            </button>
        </div>
    );
};


export const PublicProfileManager: React.FC<PublicProfileManagerProps> = ({ appData, addNotification, setPublicView }) => {
    const [settings, setSettings] = useState<PublicProfileSettings>(defaultSettings);

    useEffect(() => {
        const savedSettings = localStorage.getItem('publicProfileSettings');
        if (savedSettings) {
            setSettings(JSON.parse(savedSettings));
        }
    }, []);

    const handleSaveSettings = () => {
        localStorage.setItem('publicProfileSettings', JSON.stringify(settings));
        addNotification({ message: 'تم حفظ إعدادات الملف التعريفي العام بنجاح!', type: 'success' });
    };

    const handleToggle = (key: keyof PublicProfileSettings) => {
        setSettings(prev => ({...prev, [key]: !prev[key as keyof typeof prev]}));
    };
    
    const handleTextChange = (key: 'headline' | 'subheading', value: string) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    const handleToggleFeature = (type: 'featuredServices' | 'featuredPortfolio' | 'featuredReviews', id: string) => {
        setSettings(prev => {
            const currentList = prev[type] as string[];
            const newList = currentList.includes(id) 
                ? currentList.filter(itemId => itemId !== id)
                : [...currentList, id];
            return { ...prev, [type]: newList };
        });
    };
    
    const positiveReviews = appData.reviews.filter(r => r.rating >= 4);

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <Globe className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة الملف التعريفي العام</h2>
                </div>
                <div className="flex gap-2">
                    <Button onClick={handleSaveSettings} variant="secondary"><Save size={16} className="ms-2" /> حفظ الإعدادات</Button>
                    <Button onClick={() => setPublicView(true)}><Eye size={16} className="ms-2" /> عرض الصفحة العامة</Button>
                </div>
            </div>
            
            <div className="space-y-6">
                <Card className="!bg-background">
                    <h3 className="font-semibold text-lg mb-4">الإعدادات الأساسية</h3>
                    <div className="space-y-4">
                         <div className="flex items-center justify-between p-3 bg-container rounded-lg">
                            <label className="text-text-primary font-medium">تفعيل الصفحة العامة</label>
                            <ToggleSwitch enabled={settings.isEnabled} onChange={() => handleToggle('isEnabled')} label={settings.isEnabled ? "مفعل" : "معطل"} />
                         </div>
                         <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1">العنوان الرئيسي</label>
                            <Input value={settings.headline} onChange={(e) => handleTextChange('headline', e.target.value)} />
                         </div>
                         <div>
                            <label className="block text-sm font-medium text-text-secondary mb-1">العنوان الفرعي / النبذة</label>
                            <textarea value={settings.subheading} onChange={(e) => handleTextChange('subheading', e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                         </div>
                    </div>
                </Card>
                
                 <div className="grid md:grid-cols-3 gap-6">
                    <Card className="!bg-background">
                         <h3 className="font-semibold text-lg mb-4">الخدمات المعروضة</h3>
                         <div className="space-y-2 max-h-80 overflow-y-auto">
                            {appData.services.map(service => (
                                <FeatureItem key={service.id} item={{id: service.id, name: service.service_name}} isFeatured={settings.featuredServices.includes(service.id)} onToggle={(id) => handleToggleFeature('featuredServices', id)} />
                            ))}
                         </div>
                    </Card>
                     <Card className="!bg-background">
                         <h3 className="font-semibold text-lg mb-4">معرض الأعمال</h3>
                         <div className="space-y-2 max-h-80 overflow-y-auto">
                             {appData.portfolio.map(item => (
                                <FeatureItem key={item.id} item={{id: item.id, name: item.title}} isFeatured={settings.featuredPortfolio.includes(item.id)} onToggle={(id) => handleToggleFeature('featuredPortfolio', id)} />
                            ))}
                         </div>
                    </Card>
                     <Card className="!bg-background">
                         <h3 className="font-semibold text-lg mb-4">مراجعات العملاء</h3>
                          <div className="space-y-2 max-h-80 overflow-y-auto">
                             {positiveReviews.map(review => (
                                <FeatureItem key={review.id} item={{id: review.id, name: `مراجعة ${appData.users.find(u => u.id === review.user_id)?.name || ''} - ${review.rating} نجوم`}} isFeatured={settings.featuredReviews.includes(review.id)} onToggle={(id) => handleToggleFeature('featuredReviews', id)} />
                            ))}
                         </div>
                    </Card>
                </div>
            </div>

        </Card>
    );
};
