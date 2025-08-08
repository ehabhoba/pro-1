

import React, { useMemo } from 'react';
import { Card } from './common/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Target, PieChart as PieChartIcon, Search, AlertCircle } from 'lucide-react';
import { Campaign, User, BusinessProfile, AppData } from '../types';

interface MarketerDashboardProps {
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

export const MarketerDashboard: React.FC<MarketerDashboardProps> = ({ appData }) => {
    const { campaigns, users, businessProfiles } = appData;
    
    const activeCampaigns = campaigns.filter(c => c.status === 'active').length;
    
    const clientsMissingSeo = useMemo(() => {
        return users.filter(user => {
            if (user.role !== 'client') return false;
            const profile = businessProfiles.find(bp => bp.user_id === user.id);
            return !profile || !profile.keywords || profile.keywords.length === 0;
        });
    }, [users, businessProfiles]);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="الحملات النشطة" value={activeCampaigns} icon={<Target className="text-green-500" />} />
                 <Card>
                     <h3 className="font-semibold text-text-primary mb-4">تحسينات مطلوبة ({clientsMissingSeo.length})</h3>
                      <div className="space-y-3 max-h-[100px] overflow-y-auto">
                        {clientsMissingSeo.length > 0 ? clientsMissingSeo.slice(0,2).map(client => (
                            <div key={client.id} className="flex items-center p-2 bg-background rounded-lg border border-border-color">
                                <AlertCircle className="text-yellow-400 me-2 flex-shrink-0" size={20} />
                                <div className="text-sm">
                                    <p className="text-text-primary text-xs">العميل <span className="font-bold">{client.name}</span> يحتاج إلى كلمات مفتاحية (SEO).</p>
                                </div>
                            </div>
                        )) : (
                            <div className="flex items-center justify-center h-full text-text-secondary">
                                <p>لا توجد تحسينات مطلوبة حالياً.</p>
                            </div>
                        )}
                      </div>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
                <Card>
                     <h3 className="font-semibold text-text-primary mb-4">الفرص المتاحة</h3>
                      <div className="space-y-3 max-h-[300px] overflow-y-auto">
                        {clientsMissingSeo.map(client => (
                            <div key={client.id} className="flex items-center p-3 bg-background rounded-lg border border-border-color">
                                <AlertCircle className="text-yellow-400 me-3" size={20} />
                                <div className="text-sm">
                                    <p className="text-text-primary">العميل <span className="font-bold">{client.name}</span></p>
                                    <p className="text-text-secondary text-xs">يحتاج إلى تحديث ملفه التجاري بكلمات مفتاحية (SEO).</p>
                                </div>
                            </div>
                        ))}
                        {clientsMissingSeo.length === 0 && (
                            <div className="flex items-center justify-center h-full text-text-secondary">
                                <p>لا توجد تحسينات مطلوبة حالياً.</p>
                            </div>
                        )}
                      </div>
                </Card>
            </div>
        </div>
    );
};