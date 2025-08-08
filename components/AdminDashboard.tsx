

import React, { useMemo, useState, useEffect } from 'react';
import { BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { DollarSign, Users, TrendingUp, TrendingDown, FileText, Star as StarIcon, Bot, Loader } from 'lucide-react';
import { Card } from './common/Card';
import { User, InvoiceWithDetails, ClientReview, Service, AppData, FinancialForecast } from '../types';
import { calculateTotals, getItemsForInvoice } from '../utils/invoiceUtils';
import { generateFinancialForecast } from '../services/geminiService';

interface AdminDashboardProps {
    appData: AppData;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-container p-2 border border-border-color rounded-lg">
        <p className="label text-sm text-text-primary">{`${label}`}</p>
        <p className="intro text-xs text-green-400">{`الإيرادات : ${payload[0].value.toLocaleString()} ج.م`}</p>
      </div>
    );
  }
  return null;
};

const StarRatingDisplay = ({ rating }: { rating: number }) => (
    <div className="flex">
        {[...Array(5)].map((_, i) => (
            <StarIcon key={i} size={16} className={i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'} />
        ))}
    </div>
);


export const AdminDashboard: React.FC<AdminDashboardProps> = ({ appData }) => {
  const { users, invoices, reviews, services } = appData;
  const [forecast, setForecast] = useState<FinancialForecast | null>(null);
  const [isForecastLoading, setIsForecastLoading] = useState(true);
  
  const totalClients = users.filter(u => u.role === 'client').length;
  
  const financials = useMemo(() => {
    let totalRevenue = 0;
    let totalPaid = 0;
    let totalOutstanding = 0;
    let validInvoices = 0;

    invoices.forEach(inv => {
        if(inv.status === 'draft' || inv.status === 'cancelled') return;
        
        const items = getItemsForInvoice(inv, services);
        const { total, paid, due } = calculateTotals({ items, payments: inv.payments });
        totalRevenue += total;
        totalPaid += paid;
        totalOutstanding += due;
        validInvoices++;
    });

    return {
        totalRevenue,
        totalPaid,
        totalOutstanding,
        averageInvoiceValue: validInvoices > 0 ? totalRevenue / validInvoices : 0,
    }

  }, [invoices, services]);

  const revenueByMonth = useMemo(() => {
    const months: { [key: string]: number } = {};
    const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    
    invoices.forEach(inv => {
        if(inv.status === 'paid' || inv.status === 'partially_paid') {
            const date = new Date(inv.issue_date);
            const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
            const items = getItemsForInvoice(inv, services);
            const { total } = calculateTotals({ items, payments: inv.payments });
            if(!months[monthKey]) {
                months[monthKey] = 0;
            }
            months[monthKey] += total;
        }
    });

    return Object.entries(months).map(([key, value]) => {
        const [year, month] = key.split('-');
        return { name: `${monthNames[parseInt(month, 10)]} ${year}`, revenue: value };
    }).sort((a, b) => {
        const [aMonthName, aYearStr] = a.name.split(' ');
        const [bMonthName, bYearStr] = b.name.split(' ');
        
        const aYear = parseInt(aYearStr, 10);
        const bYear = parseInt(bYearStr, 10);

        const aDate = new Date(aYear, monthNames.indexOf(aMonthName));
        const bDate = new Date(bYear, monthNames.indexOf(bMonthName));

        return aDate.getTime() - bDate.getTime();
    });

  }, [invoices, services]);
  
   useEffect(() => {
        if (revenueByMonth.length > 1) {
            setIsForecastLoading(true);
            generateFinancialForecast(revenueByMonth)
                .then(setForecast)
                .catch(console.error)
                .finally(() => setIsForecastLoading(false));
        } else {
            setIsForecastLoading(false);
        }
    }, [revenueByMonth]);

  const outstandingData = [
      { name: 'المدفوع', value: financials.totalPaid, color: '#4ade80' },
      { name: 'المستحق', value: financials.totalOutstanding, color: '#f87171' },
  ];
  
  const latestReviews = useMemo(() => {
      return [...reviews]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 3);
  }, [reviews]);

  const StatCard = ({ title, value, icon }: { title: string; value: string; icon: React.ReactNode; }) => (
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="إجمالي الإيرادات" value={`ج.م ${financials.totalRevenue.toLocaleString()}`} icon={<TrendingUp className="text-green-500" />} />
        <StatCard title="إجمالي المستحقات" value={`ج.م ${financials.totalOutstanding.toLocaleString()}`} icon={<TrendingDown className="text-red-500" />} />
        <StatCard title="إجمالي العملاء" value={totalClients.toString()} icon={<Users className="text-yellow-500" />} />
        <Card>
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-text-secondary">التنبؤ المالي (AI)</h3>
                <Bot className="text-purple-400" />
            </div>
            <div className="mt-4 min-h-[60px]">
                {isForecastLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader size={24} className="animate-spin text-purple-400" />
                    </div>
                ) : forecast ? (
                    <div>
                        <p className="text-2xl font-bold text-text-primary">~{forecast.forecast.toLocaleString()} ج.م</p>
                        <p className="text-xs text-text-secondary mt-1">{forecast.analysis}</p>
                    </div>
                ) : (
                    <p className="text-xs text-text-secondary">لا توجد بيانات كافية للتنبؤ.</p>
                )}
            </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3">
            <h3 className="font-semibold text-text-primary mb-4">الإيرادات الشهرية</h3>
             <ResponsiveContainer width="100%" height={300}>
                <BarChart data={revenueByMonth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
                    <XAxis dataKey="name" stroke="#8b949e" fontSize={12} tickLine={false} axisLine={false}/>
                    <YAxis stroke="#8b949e" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `ج.م ${value/1000}k`} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(96, 165, 250, 0.1)' }}/>
                    <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </Card>
         <Card className="lg:col-span-2">
            <h3 className="font-semibold text-text-primary mb-4">الديون (مدفوع مقابل مستحق)</h3>
             <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                    <Pie data={outstandingData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} label={({ name, value }) => `${name}: ${value.toLocaleString()} ج.م`} >
                         {outstandingData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#161b22', border: '1px solid #30363d' }} formatter={(value: number) => `${value.toLocaleString()} ج.م`} />
                </PieChart>
            </ResponsiveContainer>
        </Card>
      </div>
      
      <Card>
          <h3 className="font-semibold text-text-primary mb-4">أحدث المراجعات</h3>
          <div className="space-y-4">
              {latestReviews.length > 0 ? latestReviews.map(review => {
                  const user = users.find(u => u.id === review.user_id);
                  return (
                      <div key={review.id} className="p-3 bg-background rounded-lg border border-border-color">
                          <div className="flex justify-between items-center mb-1">
                              <div className="flex items-center gap-2">
                                  <span className="font-bold text-text-primary">{user?.name || 'عميل غير معروف'}</span>
                                  <span className="text-xs text-text-secondary">راجع خدمة "{review.services?.service_name || 'خدمة محذوفة'}"</span>
                              </div>
                              <StarRatingDisplay rating={review.rating} />
                          </div>
                          <p className="text-sm text-text-secondary italic">"{review.comment || 'لا يوجد تعليق.'}"</p>
                      </div>
                  );
              }) : (
                  <p className="text-center text-text-secondary p-4">لا توجد مراجعات من العملاء بعد.</p>
              )}
          </div>
      </Card>
    </div>
  );
};