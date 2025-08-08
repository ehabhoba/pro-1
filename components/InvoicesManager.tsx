import React, { useState, useMemo, useEffect } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { InvoiceWithDetails, User, InvoiceItem, Order, Service, AppData } from '../types';
import { Plus, Edit, Trash2, FileText, Eye, Wallet, Link2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';
import { InvoiceDetailModal } from './InvoiceDetailModal';
import { calculateTotals, getStatus, getItemsForInvoice } from '../utils/invoiceUtils';

interface InvoicesManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

export const InvoicesManager: React.FC<InvoicesManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { invoices, users, orders, services } = appData;
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

    const [editingInvoice, setEditingInvoice] = useState<Partial<InvoiceWithDetails> | null>(null);
    const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithDetails | null>(null);
    const [selectedOrderId, setSelectedOrderId] = useState<string>('');
    const [paymentAmount, setPaymentAmount] = useState<number>(0);
    const [paymentMethod, setPaymentMethod] = useState('Cash');

    const filteredInvoices = useMemo(() => {
        if (!searchTerm) return invoices;
        const lowerCaseSearch = searchTerm.toLowerCase();
        return invoices.filter(invoice => {
            const clientName = users.find(u => u.id === invoice.user_id)?.name || '';
            return invoice.id.toLowerCase().includes(lowerCaseSearch) ||
                   clientName.toLowerCase().includes(lowerCaseSearch);
        });
    }, [invoices, users, searchTerm]);
    
    const derivedItems = useMemo(() => {
        if (!editingInvoice?.orders) return [];
        return getItemsForInvoice({ orders: editingInvoice.orders }, services);
    }, [editingInvoice?.orders, services]);

    const openEditModal = (invoice?: InvoiceWithDetails) => {
        const selectedClientId = users.find(u => u.name === (document.querySelector('select')?.value || ''))?.id;
        if (invoice) {
            setEditingInvoice(JSON.parse(JSON.stringify(invoice))); // Deep copy
        } else {
            setEditingInvoice({ 
                user_id: selectedClientId || '', 
                status: 'draft', 
                issue_date: new Date().toISOString().split('T')[0],
                payments: [],
                orders: [],
            });
        }
        setIsEditModalOpen(true);
    };

    const openViewModal = (invoice: InvoiceWithDetails) => {
        setSelectedInvoice(invoice);
        setIsViewModalOpen(true);
    };

    const openPaymentModal = (invoice: InvoiceWithDetails) => {
        setSelectedInvoice(invoice);
        const items = getItemsForInvoice(invoice, services);
        const { due } = calculateTotals({ items, payments: invoice.payments });
        setPaymentAmount(due > 0 ? due : 0);
        setIsPaymentModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الفاتورة وكل ما يتعلق بها؟')) {
            const { error } = await supabase.from('invoices').delete().match({ id });
            if (error) addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            else {
                addNotification({ message: 'تم حذف الفاتورة بنجاح', type: 'success' });
                onDataChange('invoices');
            }
        }
    };

    const handleSave = async () => {
        if (!editingInvoice || !editingInvoice.user_id) {
            addNotification({ message: "يجب ربط الفاتورة بعميل.", type: 'error' });
            return;
        }
    
        const { total } = calculateTotals({ items: derivedItems, payments: editingInvoice.payments || [] });

        const invoiceDataToSave = {
            id: editingInvoice.id,
            user_id: editingInvoice.user_id,
            status: editingInvoice.status,
            issue_date: editingInvoice.issue_date,
            amount: total,
        };
    
        const { data: savedInvoice, error } = await supabase.from('invoices').upsert(invoiceDataToSave).select().single();
    
        if (error) {
            addNotification({ message: `خطأ في حفظ الفاتورة: ${error.message}`, type: 'error' });
            return;
        }

        if (!savedInvoice) {
            addNotification({ message: 'فشل حفظ الفاتورة، لم يتم إرجاع أي سجل.', type: 'error' });
            return;
        }
    
        const invoiceId = savedInvoice.id;
        const currentOrderIds = new Set((editingInvoice.orders || []).map(o => o.id));
    
        const { data: originalLinks } = await supabase.from('invoice_orders').select('order_id').eq('invoice_id', invoiceId);
        
        const originalOrderIdList: string[] = (originalLinks || []).map(link => String(link.order_id));
        const originalOrderIds = new Set(originalOrderIdList);

        const ordersToAdd = [...currentOrderIds].filter(id => !originalOrderIds.has(id));
        const ordersToRemove = [...originalOrderIds].filter(id => !currentOrderIds.has(id));
    
        if (ordersToRemove.length > 0) {
            await supabase.from('invoice_orders').delete().eq('invoice_id', invoiceId).in('order_id', ordersToRemove);
        }
    
        if (ordersToAdd.length > 0) {
            const linksToInsert = ordersToAdd.map(order_id => ({ invoice_id: invoiceId, order_id }));
            await supabase.from('invoice_orders').insert(linksToInsert);
        }
    
        addNotification({ message: 'تم حفظ الفاتورة بنجاح!', type: 'success' });
        onDataChange('invoices');
        setIsEditModalOpen(false);
        setEditingInvoice(null);
    };
    
    const availableOrdersForClient = useMemo(() => {
       if (!editingInvoice?.user_id) return [];
       return orders.filter(o => o.user_id === editingInvoice.user_id);
    }, [editingInvoice?.user_id, orders]);
    
    const handleLinkOrder = () => {
        if (!selectedOrderId || !editingInvoice) return;
        const orderToLink = availableOrdersForClient.find(o => o.id === selectedOrderId);
        if(!orderToLink || editingInvoice.orders?.some(o => o.id === orderToLink.id)) return;
        setEditingInvoice(prev => ({ ...prev!, orders: [...(prev?.orders || []), orderToLink] }));
        setSelectedOrderId('');
    };
    
    const handleUnlinkOrder = (orderId: string) => {
        if (!editingInvoice) return;
        setEditingInvoice(prev => ({...prev!, orders: prev!.orders!.filter(o => o.id !== orderId)}));
    };

    const handleSavePayment = async () => {
        if (!selectedInvoice || paymentAmount <= 0) {
            addNotification({ message: 'الرجاء إدخال مبلغ صحيح.', type: 'error' });
            return;
        }
        const { error } = await supabase.from('payment_transactions').insert({
            invoice_id: selectedInvoice.id,
            amount: paymentAmount,
            payment_method: paymentMethod,
            transaction_date: new Date().toISOString(),
        });

        if (error) {
            addNotification({ message: `فشل إضافة الدفعة: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تمت إضافة الدفعة بنجاح', type: 'success' });
            onDataChange('payment_transactions');
            onDataChange('invoices'); // To update status
            setIsPaymentModalOpen(false);
            setSelectedInvoice(null);
        }
    };
    
    const getStatusClass = (status: InvoiceWithDetails['status']) => {
        switch(status) {
            case 'paid': return 'bg-green-500/20 text-green-400';
            case 'overdue': return 'bg-red-500/20 text-red-400';
            case 'partially_paid': return 'bg-sky-500/20 text-sky-400';
            case 'unpaid': return 'bg-yellow-500/20 text-yellow-400';
            case 'draft': return 'bg-gray-500/20 text-gray-400';
            case 'cancelled': return 'bg-slate-500/20 text-slate-400';
            default: return 'bg-gray-500/20 text-gray-400';
        }
    };

    const editingTotals = useMemo(() => {
        if (!editingInvoice) return { subtotal: 0, total: 0 };
        return calculateTotals({ items: derivedItems, payments: editingInvoice.payments || [] });
    }, [editingInvoice, derivedItems]);

    const invoiceForDetailModal = useMemo(() => {
        if (!selectedInvoice) return null;
        return {
            ...selectedInvoice,
            items: getItemsForInvoice(selectedInvoice, services),
        }
    }, [selectedInvoice, services]);

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <FileText className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة الفواتير</h2>
                </div>
                <Button onClick={() => openEditModal()} disabled={invoices.length === 0 && orders.length === 0}><Plus size={16} className="ms-2" /> إنشاء فاتورة</Button>
            </div>
            {invoices.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد فواتير لهذا العميل.</p>}
            
            <div className="min-h-[200px]">
                {filteredInvoices.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-4 py-3">رقم الفاتورة</th>
                                    <th className="px-4 py-3">العميل</th>
                                    <th className="px-4 py-3">المجموع</th>
                                    <th className="px-4 py-3">المدفوع</th>
                                    <th className="px-4 py-3">المتبقي</th>
                                    <th className="px-4 py-3">الحالة</th>
                                    <th className="px-4 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInvoices.map(invoice => {
                                    const items = getItemsForInvoice(invoice, services);
                                    const { total, paid, due } = calculateTotals({ items, payments: invoice.payments });
                                    const status = getStatus({ ...invoice, items });
                                    return (
                                        <tr key={invoice.id} className="border-b border-border-color hover:bg-container">
                                            <td className="px-4 py-4 font-mono text-xs">#{invoice.id.substring(0,8)}</td>
                                            <td className="px-4 py-4">{users.find(u => u.id === invoice.user_id)?.name || 'N/A'}</td>
                                            <td className="px-4 py-4">ج.م {total.toLocaleString()}</td>
                                            <td className="px-4 py-4 text-green-400">ج.م {paid.toLocaleString()}</td>
                                            <td className="px-4 py-4 font-bold">ج.م {due.toLocaleString()}</td>
                                            <td className="px-4 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(status)}`}>{status}</span></td>
                                            <td className="px-4 py-4 flex gap-2">
                                                <button onClick={() => openViewModal(invoice)} className="text-teal-400 hover:text-teal-300" title="عرض"><Eye size={16}/></button>
                                                <button onClick={() => openPaymentModal(invoice)} className="text-green-400 hover:text-green-300" title="إضافة دفعة"><Wallet size={16}/></button>
                                                <button onClick={() => openEditModal(invoice)} className="text-blue-400 hover:text-blue-300" title="تعديل"><Edit size={16}/></button>
                                                <button onClick={() => handleDelete(invoice.id)} className="text-red-400 hover:text-red-300" title="حذف"><Trash2 size={16}/></button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                     <p className="text-center text-text-secondary p-8">لا توجد فواتير مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title={editingInvoice?.id ? 'تعديل فاتورة' : 'إنشاء فاتورة جديدة'}>
                {editingInvoice && <div className="space-y-4 max-h-[70vh] overflow-y-auto p-1">
                    <div className="grid grid-cols-2 gap-4">
                        <select value={editingInvoice.user_id || ''} onChange={e => setEditingInvoice({...editingInvoice, user_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                            <option value="">اختر العميل...</option>
                            {users.filter(u => u.role === 'client').map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                        </select>
                        <select value={editingInvoice.status || 'draft'} onChange={e => setEditingInvoice({...editingInvoice, status: e.target.value as InvoiceWithDetails['status']})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                             <option value="draft">مسودة</option>
                             <option value="unpaid">غير مدفوعة</option>
                             <option value="cancelled">ملغاة</option>
                        </select>
                         <div><label className="text-xs text-text-secondary">تاريخ الإصدار</label><Input type="date" value={editingInvoice.issue_date?.split('T')[0] || ''} onChange={e => setEditingInvoice({...editingInvoice, issue_date: e.target.value})} /></div>
                    </div>
                    
                     <div className="border-t border-border-color pt-4">
                        <h4 className="font-semibold mb-2">ربط الطلبات بالفاتورة</h4>
                        <div className="flex gap-2">
                             <select value={selectedOrderId} onChange={e => setSelectedOrderId(e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                                <option value="">اختر طلب لربطه...</option>
                                {availableOrdersForClient.map(order => (
                                    <option key={order.id} value={order.id} disabled={editingInvoice.orders?.some(o => o.id === order.id)}>
                                        {`طلب #${order.id.substring(0,8)} - ${services.find(s=>s.id === order.service_id)?.service_name || ''}`}
                                    </option>
                                ))}
                            </select>
                            <Button onClick={handleLinkOrder} variant="secondary"><Link2 size={16} /></Button>
                        </div>
                    </div>

                    <div className="border-y border-border-color py-4">
                        <h4 className="font-semibold mb-2">الطلبات المرتبطة</h4>
                        {(editingInvoice.orders || []).map((order, index) => (
                            <div key={index} className="grid grid-cols-[1fr,auto] gap-2 items-center mb-2">
                                <Input value={`${services.find(s=>s.id === order.service_id)?.service_name || 'خدمة'} (#${order.id.substring(0,8)})`} disabled />
                                <Button onClick={() => handleUnlinkOrder(order.id)} variant="secondary" className="!p-2 h-10 w-10"><Trash2 size={16} className="text-red-400" /></Button>
                            </div>
                        ))}
                        {(editingInvoice.orders || []).length === 0 && <p className="text-xs text-text-secondary text-center">لم يتم ربط أي طلبات.</p>}
                    </div>
                    
                    <div className="p-4 bg-background rounded-lg space-y-2 text-sm">
                        <div className="flex justify-between font-bold text-lg border-t border-border-color pt-2 mt-2"><span className="text-text-primary">الإجمالي:</span><span className="text-text-primary">ج.م {editingTotals.total.toLocaleString()}</span></div>
                    </div>

                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsEditModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ الفاتورة</Button>
                    </div>
                </div>}
            </Modal>

            <Modal isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} title={`إضافة دفعة للفاتورة #${selectedInvoice?.id.substring(0,8)}`}>
                <div className="space-y-4">
                    <Input type="number" placeholder="المبلغ المدفوع" value={paymentAmount} onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)} />
                    <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option>Cash</option><option>Bank Transfer</option><option>Online Payment</option><option>Other</option>
                    </select>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsPaymentModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSavePayment}>حفظ الدفعة</Button>
                    </div>
                </div>
            </Modal>

            {invoiceForDetailModal && 
                <InvoiceDetailModal 
                    isOpen={isViewModalOpen} 
                    onClose={() => setIsViewModalOpen(false)} 
                    invoice={invoiceForDetailModal}
                    user={users.find(u => u.id === invoiceForDetailModal.user_id)}
                    addNotification={addNotification}
                />
            }
        </Card>
    );
};