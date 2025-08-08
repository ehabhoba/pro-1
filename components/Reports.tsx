

import React, { useMemo } from 'react';
import { Card } from './common/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BarChart2, CheckCircle, Smile, Clock } from 'lucide-react';
import { Order, Task, ClientReview, AppData } from '../types';

interface ReportsProps {
  appData: AppData;
}

export const Reports: React.FC<ReportsProps> = ({ appData }) => {
  const { orders, tasks, reviews } = appData;

  const completedTasks = tasks.filter(t => t.status === 'done');
  const taskCompletionRate = tasks.length > 0 ? ((completedTasks.length / tasks.length) * 100).toFixed(0) : 0;
  
  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 'N/A';
    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);
  
  const averageCompletionTime = useMemo(() => {
    const completedWithDates = completedTasks.filter(t => t.created_at && t.updated_at);
    if(completedWithDates.length === 0) return 'N/A';
    const totalTime = completedWithDates.reduce((sum, task) => {
        const start = new Date(task.created_at).getTime();
        const end = new Date(task.updated_at).getTime();
        return sum + (end - start);
    }, 0);
    const avgMillis = totalTime / completedWithDates.length;
    const avgDays = avgMillis / (1000 * 60 * 60 * 24);
    return `${avgDays.toFixed(1)} يوم`;
  }, [completedTasks]);

  const tasksByStatus = useMemo(() => {
    const data: { [key: string]: number } = { to_do: 0, in_progress: 0, in_review: 0, done: 0 };
    tasks.forEach(task => {
      if (data[task.status] !== undefined) {
        data[task.status]++;
      }
    });
    return [
      { name: 'للقيام به', value: data.to_do, color: '#9ca3af' },
      { name: 'قيد التنفيذ', value: data.in_progress, color: '#60a5fa' },
      { name: 'قيد المراجعة', value: data.in_review, color: '#f59e0b' },
      { name: 'مكتمل', value: data.done, color: '#4ade80' },
    ];
  }, [tasks]);


  const StatCard = ({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) => (
    <Card className="text-center">
        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-primary-500/20">
            {icon}
        </div>
        <p className="text-2xl font-bold text-text-primary mt-4">{value}</p>
        <h3 className="text-sm font-medium text-text-secondary mt-1">{title}</h3>
    </Card>
  );

  return (
    <div className="space-y-6">
        <div className="flex items-center gap-2">
            <BarChart2 className="text-primary-400" size={24} />
            <h2 className="text-xl font-bold text-text-primary">التقارير والتحليلات</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard title="معدل إنجاز المهام" value={`${taskCompletionRate}%`} icon={<CheckCircle className="h-6 w-6 text-primary-500" />}/>
            <StatCard title="متوسط رضا العملاء" value={`${averageRating} / 5`} icon={<Smile className="h-6 w-6 text-primary-500" />}/>
            <StatCard title="متوسط وقت الإنجاز" value={averageCompletionTime} icon={<Clock className="h-6 w-6 text-primary-500" />}/>
        </div>

        <div className="grid grid-cols-1 gap-6">
            <Card>
                <h3 className="font-semibold text-text-primary mb-4">توزيع حالات المهام</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie data={tasksByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                             const RADIAN = Math.PI / 180;
                             const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                             const x = cx + radius * Math.cos(-midAngle * RADIAN);
                             const y = cy + radius * Math.sin(-midAngle * RADIAN);
                             return (<text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central"> {`${(percent * 100).toFixed(0)}%`} </text>);
                        }}>
                             {tasksByStatus.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#161b22', border: '1px solid #30363d' }}/>
                        <Legend formatter={(value, entry) => <span className="text-text-secondary">{value}</span>}/>
                    </PieChart>
                </ResponsiveContainer>
            </Card>
        </div>
    </div>
  );
};