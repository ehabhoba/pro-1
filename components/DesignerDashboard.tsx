

import React, { useMemo } from 'react';
import { Card } from './common/Card';
import { CheckSquare, File as FileIcon, ShoppingCart, Clock } from 'lucide-react';
import { Task, ProjectFile, Order, AppData } from '../types';

interface DesignerDashboardProps {
    appData: AppData;
}

const StatCard = ({ title, value, icon }: { title: string; value: string | number; icon: React.ReactNode; }) => (
    <Card>
        <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-text-secondary">{title}</h3>
            {icon}
        </div>
        <div className="mt-4">
            <p className="text-2xl font-bold text-text-primary">{value}</p>
        </div>
    </Card>
);

export const DesignerDashboard: React.FC<DesignerDashboardProps> = ({ appData }) => {
    const { tasks, files, orders } = appData;
    
    const assignedTasks = tasks.filter(t => t.status !== 'done');
    const pendingReviewTasks = tasks.filter(t => t.status === 'in_review');

    const getStatusClass = (status: Task['status']) => {
        switch(status) {
            case 'done': return 'text-green-400';
            case 'in_progress': return 'text-blue-400';
            case 'in_review': return 'text-yellow-400';
            case 'to_do': return 'text-gray-400';
            default: return 'text-gray-400';
        }
    };
    
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="المهام المسندة" value={assignedTasks.length} icon={<CheckSquare className="text-blue-500" />} />
                <StatCard title="المهام قيد المراجعة" value={pendingReviewTasks.length} icon={<Clock className="text-yellow-500" />} />
                <StatCard title="إجمالي الملفات" value={files.length} icon={<FileIcon className="text-green-500" />} />
                <StatCard title="إجمالي الطلبات" value={orders.length} icon={<ShoppingCart className="text-purple-500" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <h3 className="font-semibold text-text-primary mb-4">المهام المسندة إليك</h3>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {assignedTasks.map(task => (
                            <div key={task.id} className="p-3 bg-background rounded-lg border border-border-color flex justify-between items-center">
                                 <div>
                                    <p className="font-semibold text-sm text-text-primary">{task.task_name}</p>
                                    <p className="text-xs text-text-secondary">طلب #{task.order_id.substring(0,8)}</p>
                                </div>
                                <span className={`text-sm font-bold ${getStatusClass(task.status)}`}>{task.status}</span>
                            </div>
                        ))}
                         {assignedTasks.length === 0 && (
                            <div className="flex items-center justify-center h-full text-text-secondary">
                                <p>لا توجد مهام مسندة حالياً.</p>
                            </div>
                        )}
                    </div>
                </Card>
                 <Card>
                    <h3 className="font-semibold text-text-primary mb-4">أحدث الملفات المرفوعة</h3>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {[...files].reverse().slice(0, 10).map(file => (
                           <a key={file.id} href={file.file_url} target="_blank" rel="noopener noreferrer" className="p-3 bg-background rounded-lg border border-border-color flex justify-between items-center hover:bg-container transition-colors">
                                <p className="font-semibold text-sm text-text-primary truncate">{file.file_name}</p>
                                <span className="text-xs text-text-secondary">{new Date(file.uploaded_at).toLocaleDateString('ar-EG')}</span>
                            </a>
                        ))}
                         {files.length === 0 && (
                            <div className="flex items-center justify-center h-full text-text-secondary">
                                <p>لم يتم رفع أي ملفات بعد.</p>
                            </div>
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
};