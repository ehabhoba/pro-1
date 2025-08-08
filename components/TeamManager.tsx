import React, { useState, useMemo } from 'react';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Modal } from './common/Modal';
import { User, AppData } from '../types';
import { Edit, Users, Shield, Briefcase, Paintbrush } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { NotificationData } from './common/Notification';

interface TeamManagerProps {
    appData: AppData;
    onDataChange: (table: string) => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
}

const roleConfig: { [key: string]: { label: string; icon: React.ReactNode; color: string } } = {
    admin: { label: 'مدير', icon: <Shield size={16} />, color: 'text-red-400' },
    marketer: { label: 'مسوق', icon: <Briefcase size={16} />, color: 'text-blue-400' },
    designer: { label: 'مصمم', icon: <Paintbrush size={16} />, color: 'text-green-400' },
};

export const TeamManager: React.FC<TeamManagerProps> = ({ appData, onDataChange, addNotification }) => {
    const { users } = appData;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);

    const teamMembers = useMemo(() => {
        return users.filter(u => u.role !== 'client');
    }, [users]);

    const handleEdit = (user: User) => {
        setEditingUser({ ...user });
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!editingUser || !editingUser.id) return;
        
        const { id, role, is_active } = editingUser;
        const updateData = { role, is_active };

        const { error } = await supabase.from('users').update(updateData).match({ id });
        
        if (error) {
            addNotification({ message: `خطأ في تحديث المستخدم: ${error.message}`, type: 'error' });
        } else {
            addNotification({ message: 'تم تحديث بيانات عضو الفريق بنجاح.', type: 'success' });
            onDataChange('users');
            setIsModalOpen(false);
            setEditingUser(null);
        }
    };

    return (
        <Card>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <Users className="text-primary-400" />
                    <h2 className="text-xl font-bold text-text-primary">إدارة الفريق</h2>
                </div>
            </div>
            <div className="min-h-[200px]">
                {teamMembers.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right text-text-secondary">
                            <thead className="text-xs text-text-primary uppercase bg-background">
                                <tr>
                                    <th className="px-6 py-3">الاسم</th>
                                    <th className="px-6 py-3">البريد الإلكتروني</th>
                                    <th className="px-6 py-3">الدور</th>
                                    <th className="px-6 py-3">الحالة</th>
                                    <th className="px-6 py-3">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {teamMembers.map(user => {
                                    const roleInfo = roleConfig[user.role] || { label: user.role, icon: null, color: 'text-text-secondary' };
                                    return (
                                        <tr key={user.id} className="border-b border-border-color hover:bg-container">
                                            <td className="px-6 py-4 font-semibold text-text-primary">{user.name}</td>
                                            <td className="px-6 py-4">{user.email}</td>
                                            <td className="px-6 py-4">
                                                <div className={`flex items-center gap-2 font-semibold ${roleInfo.color}`}>
                                                    {roleInfo.icon}
                                                    <span>{roleInfo.label}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-1 text-xs rounded-full ${user.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                                    {user.is_active ? 'نشط' : 'معطل'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <Button onClick={() => handleEdit(user)} variant="secondary" size="sm">
                                                    <Edit size={14} className="ms-1" />
                                                    تعديل
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-center p-8 text-text-secondary">لا يوجد أعضاء فريق لعرضهم.</p>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`تعديل عضو الفريق: ${editingUser?.name}`}>
                {editingUser && <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-text-secondary mb-1">الدور</label>
                        <select 
                            value={editingUser.role || ''} 
                            onChange={e => setEditingUser({ ...editingUser, role: e.target.value as User['role'] })} 
                            className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                            <option value="admin">مدير</option>
                            <option value="marketer">مسوق</option>
                            <option value="designer">مصمم</option>
                        </select>
                    </div>
                    <div className="flex items-center pt-2">
                        <input 
                            type="checkbox" 
                            id="is_active_team" 
                            checked={editingUser.is_active ?? true} 
                            onChange={e => setEditingUser({ ...editingUser, is_active: e.target.checked })} 
                            className="w-4 h-4 text-primary-600 bg-gray-700 border-gray-600 rounded focus:ring-primary-600" 
                        />
                        <label htmlFor="is_active_team" className="ms-2 text-sm font-medium text-text-primary">حساب نشط</label>
                    </div>
                    <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-border-color">
                        <Button onClick={() => setIsModalOpen(false)} variant="secondary">إلغاء</Button>
                        <Button onClick={handleSave}>حفظ التغييرات</Button>
                    </div>
                </div>}
            </Modal>
        </Card>
    );
};