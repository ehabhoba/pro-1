
import React, { useState } from 'react';
import { Modal } from './common/Modal';
import { Button } from './common/Button';
import { supabase } from '../services/supabaseClient';
import { User, Order, Service, ClientReview } from '../types';
import { NotificationData } from './common/Notification';
import { Loader, Star } from 'lucide-react';

interface ClientReviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    client: User;
    order: Order;
    service: Service | undefined;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    onDataChange: (table: string) => void;
    createDbNotification: (message: string) => Promise<void>;
}

export const ClientReviewModal: React.FC<ClientReviewModalProps> = ({ isOpen, onClose, client, order, service, addNotification, onDataChange, createDbNotification }) => {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const resetState = () => {
        setRating(0);
        setComment('');
        setHoverRating(0);
        onClose();
    };

    const handleSave = async () => {
        if (rating === 0) {
            addNotification({ message: 'الرجاء اختيار تقييم (من نجمة إلى 5 نجوم).', type: 'error' });
            return;
        }
        if (!service) {
             addNotification({ message: 'لا يمكن إرسال التقييم، الخدمة غير محددة.', type: 'error' });
            return;
        }
        setIsLoading(true);

        const newReview: Partial<ClientReview> = {
            user_id: client.id,
            service_id: service.id,
            rating: rating,
            comment: comment || null,
        };

        const { error } = await supabase.from('client_reviews').insert(newReview);
        
        setIsLoading(false);
        if (error) {
            addNotification({ message: `خطأ في إرسال المراجعة: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'شكراً لمراجعتك! نحن نقدر رأيك.', type: 'success' });
            await createDbNotification(`مراجعة جديدة بتقييم ${rating} نجوم من العميل "${client.name}" على خدمة "${service.service_name}".`);
            onDataChange('client_reviews');
            resetState();
        }
    };
    
    return (
        <Modal isOpen={isOpen} onClose={resetState} title={`مراجعة خدمة: ${service?.service_name || 'غير محدد'}`}>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">تقييمك للخدمة</label>
                    <div className="flex justify-center" onMouseLeave={() => setHoverRating(0)}>
                        {[1, 2, 3, 4, 5].map((star) => (
                             <Star
                                key={star}
                                size={32}
                                className={`cursor-pointer transition-colors ${(hoverRating || rating) >= star ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`}
                                onMouseEnter={() => setHoverRating(star)}
                                onClick={() => setRating(star)}
                            />
                        ))}
                    </div>
                </div>

                <textarea 
                    placeholder="شاركنا رأيك في الخدمة (اختياري)..." 
                    value={comment} 
                    onChange={e => setComment(e.target.value)} 
                    className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-32 resize-none" 
                />
                
                <div className="flex justify-end gap-2 mt-6">
                    <Button onClick={resetState} variant="secondary">إلغاء</Button>
                    <Button onClick={handleSave} disabled={isLoading}>
                        {isLoading && <Loader size={16} className="animate-spin ms-2" />}
                        {isLoading ? 'جاري الإرسال...' : 'إرسال المراجعة'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
