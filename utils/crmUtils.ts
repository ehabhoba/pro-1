

import { User, Order, InvoiceWithDetails, ClientReview, Service } from '../types';
import { getItemsForInvoice, getStatus } from './invoiceUtils';

export const calculateClientHealth = (
    user: User,
    orders: Order[],
    invoices: InvoiceWithDetails[],
    reviews: ClientReview[],
    services: Service[]
): { score: number; level: 'good' | 'average' | 'poor'; summary: string } => {
    let score = 50; // Start with a neutral score
    const reasons: string[] = [];

    // Order frequency and recency
    if (orders.length > 5) {
        score += 15;
        reasons.push("تاريخ طلبات قوي.");
    } else if (orders.length > 1) {
        score += 5;
    } else if (orders.length === 0) {
        score -= 20;
        reasons.push("لم يقم بأي طلبات.");
    }

    const lastOrder = orders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
    if (lastOrder) {
        const daysSinceLastOrder = (new Date().getTime() - new Date(lastOrder.created_at).getTime()) / (1000 * 3600 * 24);
        if (daysSinceLastOrder > 90) {
            score -= 10;
            reasons.push("غير نشط منذ فترة.");
        }
    }

    // Payment history
    const overdueInvoices = invoices.filter(inv => {
        const items = getItemsForInvoice(inv, services);
        return getStatus({ ...inv, items }) === 'overdue';
    });
    if (overdueInvoices.length > 0) {
        score -= 25;
        reasons.push(`لديه ${overdueInvoices.length} فواتير متأخرة.`);
    } else {
        const paidInvoices = invoices.filter(inv => inv.status === 'paid');
        if (paidInvoices.length > 2) {
            score += 15;
            reasons.push("سجل دفع ممتاز.");
        }
    }

    // Reviews and satisfaction
    if (reviews.length > 0) {
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        if (avgRating >= 4.5) {
            score += 20;
            reasons.push("تقييماته ممتازة.");
        } else if (avgRating < 3) {
            score -= 15;
            reasons.push("تقييماته منخفضة.");
        }
    }

    // Clamp score between 0 and 100
    score = Math.max(0, Math.min(100, score));

    let level: 'good' | 'average' | 'poor';
    if (score >= 75) {
        level = 'good';
    } else if (score >= 40) {
        level = 'average';
    } else {
        level = 'poor';
    }

    const summary = reasons.length > 0 ? reasons.join(' ') : "لا توجد ملاحظات خاصة.";

    return { score, level, summary };
};