import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { AppData, Communication, User, Order, UserRole } from '../types';
import { Send, Loader, MessageSquare } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface CommunicationsManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    currentUserRole: UserRole;
}

const CommunicationsManager: React.FC<CommunicationsManagerProps> = ({ appData, onDataChange, addNotification, currentUserRole }) => {
    const { orders, services, users, communications } = appData;
    const [selectedOrderId, setSelectedOrderId] = useState<string>('');
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (orders.length > 0 && !selectedOrderId) {
            setSelectedOrderId(orders[0].id);
        }
    }, [orders, selectedOrderId]);
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [communications, selectedOrderId]);

    const filteredDiscussions = useMemo(() => {
        if (!selectedOrderId) return [];
        return communications.filter(d => d.order_id === selectedOrderId).sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }, [communications, selectedOrderId]);

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !selectedOrderId) {
            addNotification({ message: 'لا يمكن إرسال رسالة فارغة أو بدون تحديد مشروع.', type: 'warning' });
            return;
        }

        setIsLoading(true);
        const { error } = await supabase.from('communications').insert({
            order_id: selectedOrderId,
            sender_role: currentUserRole,
            message: newMessage,
        });

        if (error) {
            addNotification({ message: `فشل إرسال الرسالة: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم إرسال الرسالة بنجاح.', type: 'success' });
            onDataChange('communications');
            setNewMessage('');
        }
        setIsLoading(false);
    };
    
    const getOrderDetails = (orderId: string) => {
        const order = orders.find(o => o.id === orderId);
        if(!order) return "مشروع غير معروف";
        const service = services.find(s => s.id === order.service_id);
        const client = users.find(u => u.id === order.user_id);
        return `${service?.service_name || 'خدمة'} - ${client?.name || 'عميل'}`;
    }

    const selectedOrder = useMemo(() => orders.find(o => o.id === selectedOrderId), [orders, selectedOrderId]);
    const clientForSelectedOrder = useMemo(() => users.find(u => u.id === selectedOrder?.user_id), [users, selectedOrder]);


    return (
        <Card className="flex flex-col h-[calc(100vh-10rem)]">
            <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <div className="flex items-center gap-2">
                    <MessageSquare className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">مناقشات المشاريع</h2>
                </div>
                 <div className="w-1/3">
                    <select
                        value={selectedOrderId}
                        onChange={(e) => setSelectedOrderId(e.target.value)}
                        className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                         {orders.map(order => (
                            <option key={order.id} value={order.id}>
                                #{order.id.substring(0,8)} - {getOrderDetails(order.id)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="flex-grow bg-background rounded-lg border border-border-color p-4 overflow-y-auto mb-4">
                {filteredDiscussions.length > 0 ? (
                    <div className="space-y-4">
                        {filteredDiscussions.map(discussion => {
                            const isTeamMessage = discussion.sender_role !== 'client';
                            return (
                                <div key={discussion.id} className={`flex items-end gap-2 ${isTeamMessage ? 'justify-end' : 'justify-start'}`}>
                                    {!isTeamMessage && (
                                        <div className="w-8 h-8 rounded-full bg-primary-700 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                            {clientForSelectedOrder?.name?.substring(0, 2) || 'C'}
                                        </div>
                                    )}
                                    <div className={`max-w-xl p-3 rounded-xl ${isTeamMessage ? 'bg-primary-600 text-white rounded-br-none' : 'bg-container text-text-primary rounded-bl-none'}`}>
                                        <p className="text-sm">{discussion.message}</p>
                                        <p className={`text-xs mt-1 ${isTeamMessage ? 'text-blue-200' : 'text-text-secondary'}`}>
                                            {new Date(discussion.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full text-text-secondary">
                        <p>لا توجد رسائل لهذا المشروع. ابدأ المحادثة!</p>
                    </div>
                )}
            </div>

            <div className="flex gap-2 flex-shrink-0">
                <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                    placeholder="اكتب رسالتك هنا..."
                    className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                    rows={2}
                    disabled={isLoading || !selectedOrderId}
                />
                <Button onClick={handleSendMessage} disabled={isLoading || !newMessage.trim()}>
                    {isLoading ? <Loader size={16} className="animate-spin" /> : <Send size={16} />}
                </Button>
            </div>
        </Card>
    );
};

export default CommunicationsManager;