import React, { useState, useCallback } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { NotificationData } from './common/Notification';
import { generateSimpleTextResponse } from '../services/geminiService';
import { BrainCircuit, Loader, Sparkles, FileText as FileTextIcon, Megaphone, Newspaper } from 'lucide-react';

interface AILabProps {
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

interface Preset {
    id: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    systemPrompt: string;
    userPrompt: string;
}

const presets: Preset[] = [
    {
        id: 'ad-copy',
        title: 'كتابة نص إعلاني',
        description: 'إنشاء نص إعلاني جذاب لفيسبوك.',
        icon: <Megaphone size={20} />,
        systemPrompt: 'أنت خبير إعلانات متخصص في كتابة نصوص إعلانية مقنعة وموجزة لمنصات التواصل الاجتماعي. هدفك هو زيادة التفاعل والمبيعات.',
        userPrompt: 'اكتب نصاً إعلانياً لمنتج جديد: سماعات رأس لاسلكية بخاصية عزل الضوضاء. اذكر الميزات الرئيسية: بطارية تدوم 24 ساعة، صوت نقي، وراحة فائقة. يجب أن يتضمن النص دعوة لاتخاذ إجراء (Call to Action).',
    },
    {
        id: 'blog-intro',
        title: 'مقدمة مقال',
        description: 'صياغة مقدمة مشوقة لمقال.',
        icon: <Newspaper size={20} />,
        systemPrompt: 'أنت كاتب محتوى محترف متخصص في كتابة مقدمات مقالات تجذب القارئ وتدفعه لإكمال القراءة. يجب أن تكون المقدمة موجزة وغنية بالمعلومات.',
        userPrompt: 'اكتب مقدمة لمقال بعنوان: "5 استراتيجيات لزيادة متابعينك على انستغرام في عام 2024".',
    },
    {
        id: 'email-response',
        title: 'الرد على بريد إلكتروني',
        description: 'صياغة رد احترافي على استفسار عميل.',
        icon: <FileTextIcon size={20} />,
        systemPrompt: 'أنت موظف خدمة عملاء ممتاز، تتميز بالاحترافية والود. هدفك هو الرد على استفسارات العملاء بشكل واضح ومساعد.',
        userPrompt: 'عميل يسأل عن حالة طلبه رقم #12345. قم بصياغة رد احترافي لإبلاغه بأن الطلب قيد التنفيذ وسيتم شحنه خلال 3 أيام عمل.',
    }
];

const AILab: React.FC<AILabProps> = ({ addNotification }) => {
    const [systemPrompt, setSystemPrompt] = useState(presets[0].systemPrompt);
    const [userPrompt, setUserPrompt] = useState(presets[0].userPrompt);
    const [response, setResponse] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [activePreset, setActivePreset] = useState(presets[0].id);

    const handleGenerate = useCallback(async () => {
        if (!userPrompt.trim()) {
            addNotification({ message: 'الرجاء إدخال طلب المستخدم.', type: 'warning' });
            return;
        }
        setIsLoading(true);
        setResponse('');
        try {
            const result = await generateSimpleTextResponse(userPrompt, systemPrompt);
            setResponse(result);
        } catch (error: any) {
            setResponse(`حدث خطأ: ${error.message}`);
            addNotification({ message: `فشل التوليد: ${error.message}`, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    }, [userPrompt, systemPrompt, addNotification]);
    
    const applyPreset = (preset: Preset) => {
        setSystemPrompt(preset.systemPrompt);
        setUserPrompt(preset.userPrompt);
        setActivePreset(preset.id);
        setResponse('');
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <BrainCircuit className="text-primary-400" size={24} />
                <h2 className="text-xl font-bold text-text-primary">مختبر الذكاء الاصطناعي</h2>
            </div>
            
            <Card>
                <h3 className="font-semibold text-text-primary mb-4">الإعدادات المسبقة</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {presets.map(preset => (
                        <button 
                            key={preset.id}
                            onClick={() => applyPreset(preset)}
                            className={`p-4 rounded-lg border-2 text-right transition-colors ${activePreset === preset.id ? 'border-primary-500 bg-primary-900/30' : 'border-border-color bg-container hover:bg-background'}`}
                        >
                            <div className="flex items-center gap-3 mb-2">
                                <div className="text-primary-400">{preset.icon}</div>
                                <h4 className="font-bold text-text-primary">{preset.title}</h4>
                            </div>
                            <p className="text-xs text-text-secondary">{preset.description}</p>
                        </button>
                    ))}
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="flex flex-col">
                    <h3 className="font-semibold text-text-primary mb-2">الإعدادات</h3>
                    
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-text-secondary mb-1">توجيه النظام (System Prompt)</label>
                        <textarea
                            value={systemPrompt}
                            onChange={(e) => setSystemPrompt(e.target.value)}
                            placeholder="أنت مساعد مفيد..."
                            className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-28 resize-none"
                        />
                    </div>

                    <div className="mb-4 flex-grow flex flex-col">
                        <label className="block text-sm font-medium text-text-secondary mb-1">طلب المستخدم (User Prompt)</label>
                         <textarea
                            value={userPrompt}
                            onChange={(e) => setUserPrompt(e.target.value)}
                            placeholder="اكتب طلبك هنا..."
                            className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 flex-grow resize-none"
                        />
                    </div>
                    
                    <Button onClick={handleGenerate} disabled={isLoading}>
                        {isLoading ? <Loader size={16} className="animate-spin" /> : <Sparkles size={16} />}
                        <span className="me-2">{isLoading ? 'جاري التوليد...' : 'توليد الاستجابة'}</span>
                    </Button>
                </Card>
                <Card className="flex flex-col">
                    <h3 className="font-semibold text-text-primary mb-2">النتيجة</h3>
                    <div className="flex-grow p-4 bg-background rounded-lg border border-border-color min-h-[300px] whitespace-pre-wrap text-text-primary text-sm overflow-y-auto">
                        {isLoading && (
                            <div className="flex items-center justify-center h-full">
                                <Loader size={32} className="animate-spin text-primary-500" />
                            </div>
                        )}
                        {!isLoading && !response && (
                            <div className="flex items-center justify-center h-full text-text-secondary">
                                <p>ستظهر النتيجة هنا.</p>
                            </div>
                        )}
                        {response}
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default AILab;
