
import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle } from 'lucide-react';

export interface NotificationData {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

const notificationConfig = {
    success: { icon: <CheckCircle />, color: 'green-500', name: 'نجاح'},
    error: { icon: <XCircle />, color: 'red-500', name: 'خطأ' },
    info: { icon: <Info />, color: 'blue-500', name: 'معلومة' },
    warning: { icon: <AlertTriangle />, color: 'yellow-500', name: 'تنبيه' },
};

export const Notification: React.FC<NotificationData> = ({ message, type }) => {
    const [isVisible, setIsVisible] = useState(false);
    
    useEffect(() => {
        setIsVisible(true);
        const timer = setTimeout(() => setIsVisible(false), 4500); // Start fade out before removal
        return () => clearTimeout(timer);
    }, []);

    const config = notificationConfig[type];

    return (
        <div className={`flex w-full bg-container border-s-4 border-${config.color} text-text-primary p-4 rounded-lg shadow-lg mb-2 transition-all duration-300 ease-out transform ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
            <div className={`text-${config.color} ms-3 flex-shrink-0`}>
                {config.icon}
            </div>
            <div className="me-3">
                <p className="font-bold text-sm text-text-primary">{config.name}</p>
                <p className="text-xs text-text-secondary">{message}</p>
            </div>
        </div>
    );
};