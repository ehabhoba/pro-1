
import React from 'react';
import { Bell, CheckCheck, ShoppingCart, Ticket, File, Star } from 'lucide-react';
import { Notification } from '../../types';
import { Button } from './Button';

interface NotificationCenterProps {
    notifications: Notification[];
    onClose: () => void;
    onMarkAllRead: () => void;
    onMarkOneRead: (id: string) => void;
}

const getIconForNotification = (message: string): React.ReactNode => {
    const lowerCaseMessage = message.toLowerCase();
    if (lowerCaseMessage.includes('طلب')) return <ShoppingCart size={18} className="text-primary-400" />;
    if (lowerCaseMessage.includes('تذكرة')) return <Ticket size={18} className="text-yellow-400" />;
    if (lowerCaseMessage.includes('ملف')) return <File size={18} className="text-green-400" />;
    if (lowerCaseMessage.includes('مراجعة')) return <Star size={18} className="text-amber-400" />;
    return <Bell size={18} className="text-text-secondary" />;
};

const timeSince = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return `منذ ${Math.floor(interval)} سنة`;
    interval = seconds / 2592000;
    if (interval > 1) return `منذ ${Math.floor(interval)} شهر`;
    interval = seconds / 86400;
    if (interval > 1) return `منذ ${Math.floor(interval)} يوم`;
    interval = seconds / 3600;
    if (interval > 1) return `منذ ${Math.floor(interval)} ساعة`;
    interval = seconds / 60;
    if (interval > 1) return `منذ ${Math.floor(interval)} دقيقة`;
    return `منذ ${Math.floor(seconds)} ثانية`;
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ notifications, onClose, onMarkAllRead, onMarkOneRead }) => {
    
    const unreadNotifications = notifications.filter(n => !n.is_read);
    const readNotifications = notifications.filter(n => n.is_read);

    return (
        <div className="absolute top-16 left-auto right-4 bg-container border border-border-color rounded-lg shadow-2xl w-full max-w-sm z-50">
            <div className="flex justify-between items-center p-3 border-b border-border-color">
                <h3 className="font-bold text-text-primary">الإشعارات</h3>
                {unreadNotifications.length > 0 && (
                     <Button size="sm" variant="secondary" onClick={onMarkAllRead}>
                        <CheckCheck size={14} className="ms-1" />
                        تحديد الكل كمقروء
                    </Button>
                )}
            </div>
            <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                    <div className="text-center p-8 text-text-secondary">لا توجد إشعارات جديدة.</div>
                ) : (
                    <>
                        {unreadNotifications.length > 0 && <div className="p-2 text-xs text-text-secondary font-semibold">جديد</div>}
                        {unreadNotifications.map(notification => (
                            <div key={notification.id} className="flex items-start gap-3 p-3 border-b border-border-color bg-primary-900/20 hover:bg-primary-900/40 cursor-pointer" onClick={() => onMarkOneRead(notification.id)}>
                                <div className="flex-shrink-0 mt-1">{getIconForNotification(notification.message || '')}</div>
                                <div>
                                    <p className="text-sm text-text-primary">{notification.message}</p>
                                    <p className="text-xs text-text-secondary mt-1">{timeSince(notification.created_at)}</p>
                                </div>
                            </div>
                        ))}
                        {readNotifications.length > 0 && <div className="p-2 text-xs text-text-secondary font-semibold">سابق</div>}
                        {readNotifications.map(notification => (
                             <div key={notification.id} className="flex items-start gap-3 p-3 border-b border-border-color last:border-b-0 hover:bg-container">
                                <div className="flex-shrink-0 mt-1 opacity-60">{getIconForNotification(notification.message || '')}</div>
                                <div className="opacity-60">
                                    <p className="text-sm text-text-primary">{notification.message}</p>
                                    <p className="text-xs text-text-secondary mt-1">{timeSince(notification.created_at)}</p>
                                </div>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
};
