

import React, { useState, useMemo, useEffect } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { Input } from './common/Input';
import { Task, User, Order, AppData } from '../types';
import { Plus, Edit, Trash2, CheckSquare, List, Trello } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface TaskManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    searchTerm: string;
}

type ViewMode = 'list' | 'kanban';

export const TaskManager: React.FC<TaskManagerProps> = ({ appData, onDataChange, addNotification, searchTerm }) => {
    const { users, orders } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Partial<Task> | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('kanban');

    // Local state for optimistic UI updates
    const [localTasks, setLocalTasks] = useState<Task[]>(appData.tasks);
    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
    const [dragOverColumn, setDragOverColumn] = useState<Task['status'] | null>(null);

    useEffect(() => {
        setLocalTasks(appData.tasks);
    }, [appData.tasks]);


    const filteredTasks = useMemo(() => {
        if (!searchTerm) {
            return localTasks;
        }
        const lowerCaseSearch = searchTerm.toLowerCase();
        return localTasks.filter(task =>
            task.task_name.toLowerCase().includes(lowerCaseSearch) ||
            task.task_description?.toLowerCase().includes(lowerCaseSearch)
        );
    }, [localTasks, searchTerm]);

    const handleEdit = (task: Task) => {
        setEditingTask({ ...task });
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setEditingTask({ status: 'to_do', order_id: orders[0]?.id || '' });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه المهمة؟')) {
            const { error } = await supabase.from('tasks').delete().match({ id });
            if (error) {
                addNotification({ message: `خطأ في الحذف: ${error.message}`, type: 'error' });
            } else {
                 addNotification({ message: `تم حذف المهمة بنجاح`, type: 'success' });
                onDataChange('tasks');
            }
        }
    };

    const handleSave = async () => {
        if (!editingTask) return;
        
        const { id, ...taskData } = editingTask;

        if(!taskData.order_id) {
            addNotification({ message: 'يجب ربط المهمة بطلب.', type: 'error' });
            return;
        }

        const { error } = id
            ? await supabase.from('tasks').update(taskData).match({ id })
            : await supabase.from('tasks').insert(taskData);
        
        if (error) {
            addNotification({ message: `خطأ في الحفظ: ${error.message}`, type: 'error' });
        } else {
             addNotification({ message: 'تم حفظ المهمة بنجاح', type: 'success' });
            onDataChange('tasks');
            setIsModalOpen(false);
            setEditingTask(null);
        }
    };
    
    const handleStatusUpdate = async (taskId: string, newStatus: Task['status']) => {
        const originalTasks = [...localTasks];

        // Optimistic UI update
        setLocalTasks(currentTasks =>
            currentTasks.map(t =>
                t.id === taskId ? { ...t, status: newStatus } : t
            )
        );

        const { error } = await supabase.from('tasks').update({ status: newStatus }).match({ id: taskId });

        if (error) {
            addNotification({ message: `فشل تحديث حالة المهمة: ${error.message}`, type: 'error' });
            // Revert on error
            setLocalTasks(originalTasks);
        } else {
            addNotification({ message: 'تم تحديث حالة المهمة', type: 'success' });
            // Trigger parent data refresh to ensure consistency across the app
            onDataChange('tasks');
        }
    };

    const getStatusClass = (status: Task['status']) => {
        switch(status) {
            case 'done': return { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/50' };
            case 'in_progress': return { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/50' };
            case 'in_review': return { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/50' };
            case 'to_do': return { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/50' };
            default: return { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/50' };
        }
    };
    
    const kanbanColumns: { status: Task['status']; title: string }[] = [
        { status: 'to_do', title: 'للقيام به' },
        { status: 'in_progress', title: 'قيد التنفيذ' },
        { status: 'in_review', title: 'قيد المراجعة' },
        { status: 'done', title: 'مكتمل' },
    ];

    const renderListView = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-right text-text-secondary">
                <thead className="text-xs text-text-primary uppercase bg-background">
                    <tr>
                        <th className="px-6 py-3">اسم المهمة</th>
                        <th className="px-6 py-3">الحالة</th>
                        <th className="px-6 py-3">مُسندة إلى</th>
                        <th className="px-6 py-3">تاريخ التسليم</th>
                        <th className="px-6 py-3">إجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredTasks.map(task => (
                        <tr key={task.id} className="border-b border-border-color hover:bg-container">
                            <td className="px-6 py-4 font-medium text-text-primary">{task.task_name}</td>
                            <td className="px-6 py-4"><span className={`px-2 py-1 text-xs rounded-full ${getStatusClass(task.status).bg} ${getStatusClass(task.status).text}`}>{task.status}</span></td>
                            <td className="px-6 py-4">{users.find(u => u.id === task.assigned_to)?.name || 'غير مسندة'}</td>
                            <td className="px-6 py-4">{task.due_date ? new Date(task.due_date).toLocaleDateString('ar-EG') : 'غير محدد'}</td>
                            <td className="px-6 py-4 flex gap-2">
                                <button onClick={() => handleEdit(task)} className="text-blue-400 hover:text-blue-300"><Edit size={16}/></button>
                                <button onClick={() => handleDelete(task.id)} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
    
    const renderKanbanView = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {kanbanColumns.map(column => (
                <div 
                    key={column.status} 
                    className={`bg-background rounded-lg p-2 border-t-4 ${getStatusClass(column.status).border} transition-colors ${dragOverColumn === column.status ? 'bg-primary-900/30' : ''}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDragEnter={() => setDragOverColumn(column.status)}
                    onDragLeave={() => setDragOverColumn(null)}
                    onDrop={(e) => {
                        e.preventDefault();
                        const taskId = e.dataTransfer.getData('taskId');
                        const task = localTasks.find(t => t.id === taskId);
                        if (task && task.status !== column.status) {
                            handleStatusUpdate(taskId, column.status);
                        }
                        setDragOverColumn(null);
                    }}
                >
                    <h3 className={`font-semibold text-sm p-2 ${getStatusClass(column.status).text}`}>{column.title} ({filteredTasks.filter(t => t.status === column.status).length})</h3>
                    <div className="space-y-2 min-h-[100px]">
                        {filteredTasks.filter(t => t.status === column.status).map(task => (
                             <div 
                                key={task.id} 
                                className={`bg-container p-3 rounded-md border border-border-color cursor-grab transition-opacity ${draggedTaskId === task.id ? 'opacity-50' : 'opacity-100'}`} 
                                onClick={() => handleEdit(task)}
                                draggable={true}
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('taskId', task.id);
                                    setDraggedTaskId(task.id);
                                }}
                                onDragEnd={() => setDraggedTaskId(null)}
                            >
                                <p className="font-semibold text-sm text-text-primary">{task.task_name}</p>
                                <p className="text-xs text-text-secondary mt-1">الطلب: #{task.order_id.substring(0,8)}</p>
                                <div className="flex justify-between items-center mt-2">
                                    <p className="text-xs text-text-secondary">{users.find(u => u.id === task.assigned_to)?.name || 'N/A'}</p>
                                    <p className="text-xs text-text-secondary">{task.due_date ? new Date(task.due_date).toLocaleDateString('ar-EG') : ''}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <CheckSquare className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة المهام</h2>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex items-center bg-background rounded-lg border border-border-color p-1">
                        <Button variant={viewMode === 'list' ? 'primary': 'secondary'} size="sm" onClick={() => setViewMode('list')} className="!p-2"><List size={16} /></Button>
                        <Button variant={viewMode === 'kanban' ? 'primary': 'secondary'} size="sm" onClick={() => setViewMode('kanban')} className="!p-2"><Trello size={16} /></Button>
                    </div>
                    <Button onClick={handleAdd} disabled={orders.length === 0}><Plus size={16} className="ms-2" /> إضافة مهمة</Button>
                </div>
            </div>
            
            {localTasks.length === 0 && <p className="text-center text-text-secondary mb-4">لا توجد مهام لهذا العميل.</p>}
            
            <div className="min-h-[200px]">
                {filteredTasks.length > 0 ? (
                     viewMode === 'list' ? renderListView() : renderKanbanView()
                ) : (
                     <p className="text-center text-text-secondary p-8">لا توجد مهام مطابقة للبحث.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingTask?.id ? 'تعديل مهمة' : 'إضافة مهمة'}>
                <div className="space-y-4">
                    <Input placeholder="اسم المهمة" value={editingTask?.task_name || ''} onChange={e => setEditingTask({...editingTask, task_name: e.target.value})} />
                    <textarea placeholder="وصف المهمة" value={editingTask?.task_description || ''} onChange={e => setEditingTask({...editingTask, task_description: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-24 resize-none" />
                    <select value={editingTask?.status || ''} onChange={e => setEditingTask({...editingTask, status: e.target.value as Task['status']})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="to_do">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="in_review">In Review</option>
                        <option value="done">Done</option>
                    </select>
                    <select value={editingTask?.assigned_to || ''} onChange={e => setEditingTask({...editingTask, assigned_to: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">إسناد إلى...</option>
                        {users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                    <select value={editingTask?.order_id || ''} onChange={e => setEditingTask({...editingTask, order_id: e.target.value})} className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500">
                        <option value="">ربط بالطلب...</option>
                        {orders.map(order => <option key={order.id} value={order.id}>{`طلب #${order.id.substring(0,8)}`}</option>)}
                    </select>
                    <Input type="date" value={editingTask?.due_date ? new Date(editingTask.due_date).toISOString().split('T')[0] : ''} onChange={e => setEditingTask({...editingTask, due_date: e.target.value})} />
                    <div className="flex justify-end gap-2 mt-6">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ</Button>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};