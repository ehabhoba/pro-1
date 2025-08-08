
import React, { useState, useMemo } from 'react';
import { AppData } from '../types';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { ChevronLeft, ChevronRight, CheckSquare, CalendarClock, Calendar as CalendarIcon } from 'lucide-react';

interface CalendarEvent {
    id: string;
    date: Date;
    title: string;
    type: 'task' | 'post';
}

interface CalendarPageProps {
    appData: AppData;
}

const EventPill: React.FC<{ event: CalendarEvent }> = ({ event }) => {
    const config = {
        task: {
            icon: <CheckSquare size={14} className="text-blue-300" />,
            bgColor: 'bg-blue-900/50 hover:bg-blue-800/50',
            textColor: 'text-blue-200'
        },
        post: {
            icon: <CalendarClock size={14} className="text-green-300" />,
            bgColor: 'bg-green-900/50 hover:bg-green-800/50',
            textColor: 'text-green-200'
        }
    };
    const { icon, bgColor, textColor } = config[event.type];

    return (
        <div className={`flex items-center gap-2 p-1.5 rounded-md text-xs cursor-pointer ${bgColor} ${textColor} mb-1 transition-colors`}>
            {icon}
            <span className="truncate">{event.title}</span>
        </div>
    );
};


export const CalendarPage: React.FC<CalendarPageProps> = ({ appData }) => {
    const [currentDate, setCurrentDate] = useState(new Date());

    const eventsByDate = useMemo(() => {
        const eventsMap = new Map<string, CalendarEvent[]>();

        appData.tasks.forEach(task => {
            if (task.due_date) {
                const date = new Date(task.due_date);
                date.setHours(0, 0, 0, 0); // Normalize to start of day
                const key = date.toISOString().split('T')[0];
                if (!eventsMap.has(key)) eventsMap.set(key, []);
                eventsMap.get(key)!.push({
                    id: task.id,
                    date,
                    title: task.task_name,
                    type: 'task'
                });
            }
        });

        appData.scheduledPosts.forEach(post => {
            if (post.schedule_time) {
                const date = new Date(post.schedule_time);
                date.setHours(0, 0, 0, 0); // Normalize
                const key = date.toISOString().split('T')[0];
                if (!eventsMap.has(key)) eventsMap.set(key, []);
                eventsMap.get(key)!.push({
                    id: post.id,
                    date,
                    title: post.content_text?.substring(0, 30) || 'منشور مجدول',
                    type: 'post'
                });
            }
        });
        return eventsMap;
    }, [appData.tasks, appData.scheduledPosts]);

    const handlePrevMonth = () => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    };

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthName = currentDate.toLocaleString('ar-EG', { month: 'long', year: 'numeric' });

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const calendarDays = Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} className="border-e border-b border-border-color"></div>);

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateKey = date.toISOString().split('T')[0];
        const dayEvents = eventsByDate.get(dateKey) || [];

        const isToday = new Date().toISOString().split('T')[0] === dateKey;

        calendarDays.push(
            <div key={day} className="border-e border-b border-border-color p-2 min-h-36 flex flex-col">
                <span className={`font-bold ${isToday ? 'bg-primary-500 text-white rounded-full w-7 h-7 flex items-center justify-center' : 'text-text-primary'}`}>{day}</span>
                <div className="flex-grow mt-2 overflow-y-auto">
                    {dayEvents.map(event => <EventPill key={event.id} event={event} />)}
                </div>
            </div>
        );
    }

    const weekdays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

    return (
        <Card>
             <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <CalendarIcon className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">التقويم</h2>
                </div>
                <div className="flex items-center gap-4">
                    <h3 className="text-lg font-bold text-text-primary">{monthName}</h3>
                    <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={handlePrevMonth} className="!p-2"><ChevronRight size={16} /></Button>
                        <Button variant="secondary" size="sm" onClick={handleNextMonth} className="!p-2"><ChevronLeft size={16} /></Button>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-7 border-t border-s border-border-color">
                {weekdays.map(day => (
                    <div key={day} className="text-center font-semibold text-text-secondary p-3 border-e border-b border-border-color bg-background">
                        {day}
                    </div>
                ))}
                {calendarDays}
            </div>
        </Card>
    );
};
