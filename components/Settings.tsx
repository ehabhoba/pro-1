

import React, { useState } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { Settings as SettingsIcon, Key, Zap, MessageSquare, Loader, Info, Webhook, FileScan, PhoneCall } from 'lucide-react';
import { GREENAPI_INSTANCE_ID, GREENAPI_API_TOKEN, SUPABASE_URL, SMS_ACCOUNT_ID, SMS_API_KEY, SMS_LICENSE } from '../constants';
import { sendWhatsAppMessage } from '../services/whatsappService';
import { triggerSmsApi } from '../utils/smsService';
import { NotificationData } from './common/Notification';

interface SettingsProps {
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

const ToggleSwitch = ({ enabled, onChange }: { enabled: boolean; onChange: () => void }) => (
    <div className="flex items-center">
      <span className={`me-3 text-sm font-medium ${enabled ? 'text-green-400' : 'text-text-secondary'}`}>{enabled ? 'Yes' : 'No'}</span>
      <button onClick={onChange} className={`${enabled ? 'bg-primary-600' : 'bg-gray-600'} relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-container`}>
        <span className={`${enabled ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 transform rounded-full bg-white transition-transform`} />
      </button>
    </div>
);

const SettingRow = ({ label, tooltip, children }: { label: string; tooltip: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-2"><span className="text-text-primary text-sm">{label}</span>
            <div className="group relative"><Info size={14} className="text-text-secondary cursor-pointer" /><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-background border border-border-color rounded-lg text-xs text-text-secondary opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">{tooltip}</div></div>
        </div>
        <div>{children}</div>
    </div>
);

export const Settings: React.FC<SettingsProps> = ({ addNotification }) => {
    const [testWhatsappNumber, setTestWhatsappNumber] = useState('');
    const [testSmsNumber, setTestSmsNumber] = useState('');
    const [isTestingWhatsapp, setIsTestingWhatsapp] = useState(false);
    
    const [webhookSettings, setWebhookSettings] = useState({
        webhookUrl: '', authHeader: '', onIncomingMessage: true, onOutgoingMessage: true, onOutgoingApiMessage: true,
        onDeletedMessage: false, onEditedMessage: false, onSentMessageStatus: true, onAccountStateChange: true,
        onChatBlock: true, onSurvey: true, onCall: true,
    });

    const handleToggle = (key: keyof typeof webhookSettings) => setWebhookSettings(prev => ({ ...prev, [key]: !prev[key as keyof typeof webhookSettings] }));
    const handleInputChange = (key: keyof typeof webhookSettings, value: string) => setWebhookSettings(prev => ({ ...prev, [key]: value }));
    const handleSaveWebhooks = () => {
        addNotification({message: 'تم حفظ إعدادات Webhook (تجريبي)', type: 'info'});
        console.log("Saving Webhook Settings:", webhookSettings);
    };

    const handleTestWhatsapp = async () => {
        if (!testWhatsappNumber) { addNotification({message: 'الرجاء إدخال رقم هاتف للتجربة.', type: 'error'}); return; }
        setIsTestingWhatsapp(true);
        try {
            await sendWhatsAppMessage(testWhatsappNumber, 'رسالة تجريبية من منصة EhabGM!');
            addNotification({message: 'تم إرسال الرسالة التجريبية بنجاح!', type: 'success'});
        } catch (error: any) {
            addNotification({message: `فشل إرسال الرسالة: ${error.message}`, type: 'error'});
        } finally {
            setIsTestingWhatsapp(false);
        }
    };

    const handleTestSms = () => {
        if (!testSmsNumber) { addNotification({message: 'الرجاء إدخال رقم هاتف للتجربة.', type: 'error'}); return; }
        const message = "رسالة اختبار من منصة EhabGM!";
        const smsLink = triggerSmsApi(testSmsNumber, message);
        window.open(smsLink, '_blank');
        addNotification({message: 'تم إنشاء رابط الاختبار. قد يطلب منك المتصفح أو الهاتف الإذن.', type: 'info'});
    };


    const ApiKeyCard = ({ title, apiKey, isEnv = false }: { title: string, apiKey?: string, isEnv?: boolean }) => (
        <div className="bg-background p-4 rounded-lg border border-border-color">
            <h4 className="font-semibold text-text-primary mb-2">{title}</h4>
             {isEnv ? (<Input readOnly value="Loaded from Environment" disabled className="!text-green-400 !bg-green-500/10 !border-green-500/20" />) 
             : (<Input readOnly value={apiKey ? (apiKey.length > 20 ? apiKey.slice(0, 15) + '...' : apiKey) : 'N/A'} />)}
        </div>
    );

    return (
        <div className="space-y-6">
            <Card>
                <div className="flex items-center gap-2 mb-6"><Key className="text-primary-400" /><h3 className="text-xl font-bold text-text-primary">إدارة مفاتيح API</h3></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ApiKeyCard title="Supabase URL" apiKey={SUPABASE_URL} />
                    <ApiKeyCard title="Google Gemini API Key" isEnv={true} />
                    <ApiKeyCard title="GreenAPI Instance ID" apiKey={GREENAPI_INSTANCE_ID} />
                    <ApiKeyCard title="GreenAPI API Token" apiKey={GREENAPI_API_TOKEN} />
                    <ApiKeyCard title="SMS API Key" apiKey={SMS_API_KEY} />
                    <ApiKeyCard title="SMS Account ID" apiKey={SMS_ACCOUNT_ID} />
                </div>
                <p className="text-xs text-text-secondary mt-4">مفاتيح API معروضة لأغراض توضيحية. في بيئة الإنتاج، يجب تخزينها بأمان في متغيرات البيئة.</p>
            </Card>

            <Card>
                <div className="flex items-center gap-2 mb-6"><Zap className="text-primary-400" /><h3 className="text-xl font-bold text-text-primary">التكاملات</h3></div>
                <div className="space-y-4">
                    <div className="bg-background p-4 rounded-lg border border-border-color">
                         <div className="flex items-center gap-3"><MessageSquare className="text-green-500" size={24}/><div><h4 className="font-semibold text-text-primary">GreenAPI (WhatsApp)</h4><p className="text-sm text-text-secondary">الحالة: <span className="text-green-400">متصل</span></p></div></div>
                        <div className="mt-4 flex items-center gap-2"><Input placeholder="رقم هاتف للتجربة" value={testWhatsappNumber} onChange={(e) => setTestWhatsappNumber(e.target.value)} /><Button onClick={handleTestWhatsapp} disabled={isTestingWhatsapp}>{isTestingWhatsapp ? <Loader size={16} className="animate-spin" /> : 'إرسال تجريبي'}</Button></div>
                    </div>
                    <div className="bg-background p-4 rounded-lg border border-border-color">
                         <div className="flex items-center gap-3"><PhoneCall className="text-sky-500" size={24}/><div><h4 className="font-semibold text-text-primary">SMS API</h4><p className="text-sm text-text-secondary">الحالة: <span className="text-green-400">متصل</span></p></div></div>
                        <div className="mt-4 flex items-center gap-2"><Input placeholder="رقم هاتف للتجربة" value={testSmsNumber} onChange={(e) => setTestSmsNumber(e.target.value)} /><Button onClick={handleTestSms}>إرسال تجريبي</Button></div>
                    </div>
                    <div className="bg-background p-4 rounded-lg border border-border-color">
                        <div className="flex items-center gap-3"><FileScan className="text-amber-500" size={24}/><div><h4 className="font-semibold text-text-primary">Ad Report Analysis (AI)</h4><p className="text-sm text-text-secondary">الحالة: <span className="text-green-400">نشط</span></p></div></div>
                        <p className="text-xs text-text-secondary mt-2">لا توجد إعدادات إضافية مطلوبة حاليًا. يتم استخدام مفتاح Gemini API.</p>
                    </div>
                </div>
            </Card>

            <Card>
                <div className="flex items-center gap-2 mb-4"><Webhook className="text-primary-400" /><h3 className="text-xl font-bold text-text-primary">Webhooks</h3></div>
                <div className="divide-y divide-border-color">
                    <SettingRow label="Webhook Url" tooltip="The URL to which Green API will send webhook notifications."><Input className="w-80" placeholder="https://example.com/webhook" value={webhookSettings.webhookUrl} onChange={(e) => handleInputChange('webhookUrl', e.target.value)}/></SettingRow>
                    <SettingRow label="Webhook authorization header" tooltip="Optional authorization header sent with each webhook for security."><Input className="w-80" placeholder="e.g., Bearer your_secret_token" value={webhookSettings.authHeader} onChange={(e) => handleInputChange('authHeader', e.target.value)}/></SettingRow>
                    {Object.entries({ onIncomingMessage: 'Receive webhooks on incoming messages and files', onOutgoingMessage: 'Receive webhooks on messages sent from phone', onOutgoingApiMessage: 'Receive webhooks on messages sent from API', onDeletedMessage: 'Get notifications about deleted messages', onEditedMessage: 'Get notifications about edited messages', onSentMessageStatus: 'Receive webhooks on sent messages statuses', onAccountStateChange: 'Receive on change of the account authorization state', onChatBlock: 'Get notifications about incoming chat blocks', onSurvey: 'Get notifications about surveys', onCall: 'Get notifications about calls',
                    }).map(([key, label]) => (<SettingRow key={key} label={label} tooltip={`Enable/disable notifications for: ${label}`}><ToggleSwitch enabled={webhookSettings[key as keyof typeof webhookSettings] as boolean} onChange={() => handleToggle(key as keyof typeof webhookSettings)}/></SettingRow>))}
                </div>
                 <div className="flex justify-end mt-6"><Button onClick={handleSaveWebhooks}>حفظ الإعدادات</Button></div>
            </Card>
        </div>
    );
};