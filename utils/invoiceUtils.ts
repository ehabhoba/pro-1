
import { InvoiceWithDetails, InvoiceItem, Service } from '../types';

export interface InvoiceForTotals {
  items: InvoiceItem[];
  payments: InvoiceWithDetails['payments'];
}

export interface InvoiceForStatus extends InvoiceForTotals {
  status: InvoiceWithDetails['status'];
  issue_date: InvoiceWithDetails['issue_date'];
}

export const getItemsForInvoice = (invoice: Pick<InvoiceWithDetails, 'orders'>, services: Service[]): InvoiceItem[] => {
   return invoice.orders.map(order => {
        const service = services.find(s => s.id === order.service_id);
        return {
            id: order.id,
            description: service?.service_name || 'خدمة غير معروفة',
            quantity: 1,
            unit_price: service?.base_price || 0,
        };
    });
};

export const calculateTotals = (invoice: InvoiceForTotals) => {
    const total = (invoice.items || []).reduce((acc, item) => acc + (item.quantity * item.unit_price), 0);
    const paid = (invoice.payments || []).reduce((acc, p) => acc + p.amount, 0);
    const due = total - paid;
    return { subtotal: total, total, paid, due }; // Subtotal is the same as total without discounts
};

export const getStatus = (invoice: InvoiceForStatus): InvoiceWithDetails['status'] => {
    const { total, paid, due } = calculateTotals(invoice);
    
    // Explicitly handle draft and cancelled first
    if (invoice.status === 'draft' || invoice.status === 'cancelled') return invoice.status;
    
    if (total <= 0 || paid >= total) return 'paid';
    if (paid > 0) return 'partially_paid';

    // Now it's either unpaid or overdue
    const issueDate = new Date(invoice.issue_date);
    const today = new Date();
    
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + 14); // 14-day grace period

    if (today > dueDate) {
        return 'overdue';
    }
    
    return 'unpaid';
};
