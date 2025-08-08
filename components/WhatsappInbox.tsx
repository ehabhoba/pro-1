import React from 'react';
import { Card } from './common/Card';
import { MessageCircle } from 'lucide-react';
import { AppData } from '../types';

interface WhatsappInboxProps {
    appData: AppData;
}

const WhatsappInbox: React.FC<WhatsappInboxProps> = ({ appData }) => {
    return (
        <Card>
            <div className="flex items-center gap-2 mb-4">
                <MessageCircle className="text-green-500" />
                <h2 className="text-xl font-bold text-text-primary">صندوق رسائل واتساب</h2>
            </div>
            <div className="flex items-center justify-center h-64 bg-background rounded-lg">
                <p className="text-text-secondary">ميزة صندوق رسائل واتساب قيد التطوير.</p>
            </div>
        </Card>
    );
};

export default WhatsappInbox;
