import React, { useState, useEffect, useCallback } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Plus, Edit, Trash2, Search, Table, Loader, AlertTriangle, Database as DatabaseIcon } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { ALL_TABLES } from '../constants';
import { NotificationData } from './common/Notification';
import { Database } from '../types';

interface DatabaseExplorerProps {
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

export const DatabaseExplorer: React.FC<DatabaseExplorerProps> = ({ onDataChange, addNotification }) => {
    const [activeTable, setActiveTable] = useState<string>('users');
    const [tableData, setTableData] = useState<any[]>([]);
    const [columns, setColumns] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<any>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchTableData = useCallback(async (tableName: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const { data, error } = await supabase.from(tableName).select('*').limit(100);
            if (error) throw error;

            setTableData(data || []);
            if (data && data.length > 0) {
                setColumns(Object.keys(data[0]));
            } else {
                 setColumns([]); // Or fetch schema if table is empty
            }
        } catch (err: any) {
            setError(err.message);
            addNotification({ message: `خطأ في جلب بيانات جدول ${tableName}: ${err.message}`, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    }, [addNotification]);
    
    useEffect(() => {
        fetchTableData(activeTable);
    }, [activeTable, fetchTableData]);

    const filteredData = tableData.filter(item =>
        Object.values(item).some(val => 
            String(val).toLowerCase().includes(searchTerm.toLowerCase())
        )
    );

    const handleEdit = (item: any) => {
        setEditingItem({ ...item });
        setIsModalOpen(true);
    };
    
    const handleAdd = () => {
        const newItem: {[key: string]: any} = {};
        columns.forEach(col => {
            if (col !== 'id' && col !== 'created_at' && col !== 'updated_at') {
                 newItem[col] = '';
            }
        });
        setEditingItem(newItem);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: any) => {
        if (window.confirm('هل أنت متأكد من حذف هذا السجل؟ قد يؤثر على سجلات أخرى مرتبطة به.')) {
            const { error } = await supabase.from(activeTable).delete().match({ id });
            if (error) {
                 addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            } else {
                 addNotification({ message: 'تم الحذف بنجاح', type: 'success' });
                 fetchTableData(activeTable); // Refresh data
                 onDataChange(activeTable);
            }
        }
    };

    const handleSave = async () => {
        if(!editingItem) return;

        // Don't attempt to edit these columns
        const { id, created_at, updated_at, ...saveData } = editingItem;
        
        type TableName = keyof Database['public']['Tables'];
        const tableName = activeTable as TableName;

        const { error } = id
            ? await supabase.from(tableName).update(saveData as any).match({ id })
            : await supabase.from(tableName).insert(saveData as any);

        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم حفظ السجل بنجاح', type: 'success' });
            setIsModalOpen(false);
            setEditingItem(null);
            fetchTableData(activeTable); // Refresh data
            onDataChange(activeTable);
        }
    };

    const renderTable = () => {
        if (isLoading) return <div className="flex justify-center items-center p-8"><Loader className="animate-spin text-primary-500" size={32}/></div>;
        if (error) return <div className="flex justify-center items-center p-8 text-red-500 gap-2"><AlertTriangle /><span>خطأ: {error}</span></div>;
        if (tableData.length === 0) return <div className="text-center p-8 text-text-secondary">لا توجد بيانات في هذا الجدول.</div>;
        
        return (
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-right text-text-secondary">
                    <thead className="text-xs text-text-primary uppercase bg-background">
                        <tr>
                            {columns.map(col => <th key={col} className="px-6 py-3 truncate">{col}</th>)}
                            <th className="px-6 py-3">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.map((item) => (
                            <tr key={item.id} className="border-b border-border-color hover:bg-container">
                                {columns.map(col => (
                                    <td key={col} className="px-6 py-4 max-w-xs truncate">
                                        {typeof item[col] === 'boolean' ? (item[col] ? 'نعم' : 'لا') : String(item[col] ?? 'NULL')}
                                    </td>
                                ))}
                                <td className="px-6 py-4 flex gap-2">
                                    <button onClick={() => handleEdit(item)} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                    <button onClick={() => handleDelete(item.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return (
        <Card>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <DatabaseIcon className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">مستكشف قاعدة البيانات</h2>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary" size={18} />
                        <Input 
                            type="text" 
                            placeholder="بحث في الجدول..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-64 !ps-10"
                        />
                    </div>
                    <Button onClick={handleAdd} disabled={isLoading || columns.length === 0}><Plus size={16} className="ms-2" /> إضافة سجل</Button>
                </div>
            </div>

            <div className="border-b border-border-color mb-4">
                <div className="flex space-x-4 -mb-px overflow-x-auto pb-2" dir="ltr">
                    {ALL_TABLES.map((tableName) => (
                        <button key={tableName} onClick={() => setActiveTable(tableName)} className={`whitespace-nowrap py-4 px-3 border-b-2 font-medium text-sm ${activeTable === tableName ? 'border-primary-500 text-primary-500' : 'border-transparent text-text-secondary hover:text-text-primary hover:border-gray-500'}`}>
                            {tableName}
                        </button>
                    ))}
                </div>
            </div>

            {renderTable()}

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem?.id ? `تعديل سجل في ${activeTable}` : `إضافة سجل إلى ${activeTable}`}>
                <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
                    {editingItem && Object.keys(editingItem).filter(key => key !== 'id' && key !== 'created_at' && key !== 'updated_at').map(key => (
                        <div key={key}>
                            <label className="block text-sm font-medium text-text-secondary mb-1">{key}</label>
                            <Input
                                value={editingItem[key] ?? ''}
                                onChange={e => setEditingItem({...editingItem, [key]: e.target.value})}
                            />
                        </div>
                    ))}
                    <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-border-color">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ التغييرات</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};