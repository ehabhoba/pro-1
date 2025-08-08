
import React from 'react';
import { Modal } from './common/Modal';
import { Button } from './common/Button';
import { InvoiceWithDetails, User, InvoiceItem } from '../types';
import { Download, MessageSquare } from 'lucide-react';
import { sendWhatsAppMessage } from '../services/whatsappService';
import { NotificationData } from './common/Notification';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { calculateTotals } from '../utils/invoiceUtils';

interface InvoiceDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    invoice: InvoiceWithDetails & { items: InvoiceItem[] };
    user: User | undefined;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

// Extend jsPDF with autoTable using a type intersection for better type safety
type jsPDFWithAutoTable = jsPDF & {
    autoTable: (options: any) => jsPDFWithAutoTable;
    lastAutoTable: {
        finalY: number;
    };
};

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({ isOpen, onClose, invoice, user, addNotification }) => {
    if (!invoice) return null;

    const { total, paid, due } = calculateTotals(invoice);
    
    const handleDownloadPdf = () => {
        // NOTE: jsPDF has limited support for Arabic characters with default fonts.
        // For full support, a custom font supporting Arabic glyphs would need to be embedded.
        // The generated PDF structure will be correct, but text rendering might be garbled.
        const doc = new jsPDF() as jsPDFWithAutoTable;
        
        // Header
        doc.setFontSize(20);
        doc.text("Invoice", 14, 22);
        doc.setFontSize(12);
        doc.text(`Invoice #: ${invoice.id.substring(0,8)}`, 14, 30);
        doc.text(`Issue Date: ${new Date(invoice.issue_date).toLocaleDateString()}`, 14, 36);

        // Client Info
        doc.text("Bill To:", 14, 50);
        doc.text(user?.name || 'N/A', 14, 56);
        doc.text(user?.email || '', 14, 62);

        // Table
        const tableColumn = ["Description", "Quantity", "Unit Price", "Total"];
        const tableRows: any[] = [];

        invoice.items.forEach(item => {
            const itemData = [
                item.description,
                item.quantity,
                `EGP ${item.unit_price.toFixed(2)}`,
                `EGP ${(item.quantity * item.unit_price).toFixed(2)}`
            ];
            tableRows.push(itemData);
        });

        doc.autoTable({
            startY: 70,
            head: [tableColumn],
            body: tableRows,
            theme: 'striped',
            headStyles: { fillColor: [37, 99, 235] }
        });

        // Totals
        const finalY = doc.lastAutoTable.finalY;
        doc.setFontSize(12);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(`Total: EGP ${total.toFixed(2)}`, 14, finalY + 16);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.text(`Paid: EGP ${paid.toFixed(2)}`, 14, finalY + 22);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(`Balance Due: EGP ${due.toFixed(2)}`, 14, finalY + 30);
        
        doc.save(`Invoice-${invoice.id.substring(0,8)}.pdf`);
        addNotification({ message: 'تم تحميل الفاتورة بنجاح.', type: 'success' });
    };

    const handleSendWhatsapp = async () => {
        if (!user?.whatsapp_number) {
            addNotification({ message: 'لا يوجد رقم واتساب مسجل لهذا العميل.', type: 'error' });
            return;
        }
        const message = `
مرحباً ${user.name},
إليك ملخص فاتورتك رقم #${invoice.id.substring(0,8)}:
- الإجمالي: *ج.م ${total.toLocaleString()}*
- المدفوع: *ج.م ${paid.toLocaleString()}*
- المتبقي: *ج.م ${due.toLocaleString()}*

شكراً لتعاملك معنا!
        `.trim();

        try {
            await sendWhatsAppMessage(user.whatsapp_number, message);
            addNotification({ message: 'تم إرسال ملخص الفاتورة عبر واتساب بنجاح!', type: 'success' });
        } catch (error: any) {
            addNotification({ message: `فشل إرسال الرسالة: ${error.message}`, type: 'error' });
        }
    };


    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`فاتورة #${invoice.id.substring(0, 8)}`}>
            <div id="invoice-content" className="p-4 bg-background rounded-lg text-text-primary">
                {/* Header */}
                <div className="flex justify-between items-start pb-4 border-b border-border-color">
                    <div>
                        <h2 className="text-2xl font-bold text-white">فاتورة</h2>
                        <p className="text-sm">EhabGM</p>
                        <p className="text-xs text-text-secondary">info@ehabgm.com</p>
                    </div>
                    <div className="text-right">
                        <p className="font-semibold text-white">رقم الفاتورة: #{invoice.id.substring(0, 8)}</p>
                        <p className="text-sm">تاريخ الإصدار: {new Date(invoice.issue_date).toLocaleDateString('ar-EG')}</p>
                    </div>
                </div>

                {/* Client Info */}
                <div className="py-4">
                    <h3 className="text-sm font-semibold text-text-secondary mb-1">فاتورة إلى:</h3>
                    <p className="font-bold text-white">{user?.name || 'عميل غير محدد'}</p>
                    <p className="text-sm text-text-secondary">{user?.email}</p>
                    <p className="text-sm text-text-secondary">{user?.phone_number}</p>
                </div>
                
                {/* Items Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right">
                        <thead className="bg-container">
                            <tr>
                                <th className="p-2 text-white font-semibold text-start">الصنف</th>
                                <th className="p-2 text-white font-semibold">الكمية</th>
                                <th className="p-2 text-white font-semibold">سعر الوحدة</th>
                                <th className="p-2 text-white font-semibold text-end">المجموع</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoice.items.map((item, index) => (
                                <tr key={index} className="border-b border-border-color">
                                    <td className="p-2 text-start">{item.description}</td>
                                    <td className="p-2 text-center">{item.quantity}</td>
                                    <td className="p-2 text-center">{item.unit_price.toLocaleString()}</td>
                                    <td className="p-2 text-end">{(item.quantity * item.unit_price).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals Section */}
                <div className="flex justify-end mt-4">
                    <div className="w-full max-w-xs space-y-2 text-sm">
                        <div className="flex justify-between font-bold text-lg border-t border-border-color pt-2 mt-2"><span className="text-white">الإجمالي:</span><span className="text-white">ج.م {total.toLocaleString()}</span></div>
                        <div className="flex justify-between"><span className="text-text-secondary">المدفوع:</span><span className="text-green-400">ج.م {paid.toLocaleString()}</span></div>
                        <div className="flex justify-between font-bold text-lg bg-primary-900/50 p-2 rounded-md"><span className="text-white">المتبقي:</span><span className="text-white">ج.م {due.toLocaleString()}</span></div>
                    </div>
                </div>
            </div>
            <div className="flex justify-end gap-2 mt-6 p-4 border-t border-border-color">
                <Button onClick={handleSendWhatsapp} variant="secondary" disabled={!user?.whatsapp_number}><MessageSquare size={16} className="ms-2" /> إرسال واتساب</Button>
                <Button onClick={handleDownloadPdf}><Download size={16} className="ms-2" /> تحميل PDF</Button>
                <Button onClick={onClose} variant="secondary">إغلاق</Button>
            </div>
        </Modal>
    );
};
