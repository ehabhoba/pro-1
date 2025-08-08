

import React from 'react';
import { BarChart, Users, Settings, Bot, Database, Target, Briefcase, CheckSquare, FileText, File, BarChart2, TestTubeDiagonal, ShoppingCart, Library, PieChart, Star, ClipboardList, Package, UserSquare, Workflow, BookUser, CalendarClock, Ticket as TicketIcon, Image as ImageIcon, Cpu, Rocket, BrainCircuit, Calendar, BookOpen, Globe, Zap, MessageSquare, MessageCircle } from 'lucide-react';
import { NavItem, Page, UserRole } from './types';

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'التركيز اليومي', icon: <Zap size={20} />, roles: ['admin', 'marketer', 'designer'] },
  { id: 'analytics', label: 'التحليلات', icon: <BarChart size={20} />, roles: ['admin', 'marketer', 'designer'] },
  { id: 'crm', label: 'إدارة العملاء', icon: <BookUser size={20} />, roles: ['admin', 'marketer'] },
  { id: 'orders', label: 'الطلبات', icon: <ShoppingCart size={20} />, roles: ['admin', 'designer'] },
  { id: 'tasks', label: 'المهام', icon: <CheckSquare size={20} />, roles: ['admin', 'designer'] },
  { id: 'invoices', label: 'الفواتير', icon: <FileText size={20} />, roles: ['admin'] },
  { id: 'campaigns', label: 'الحملات الإعلانية', icon: <Target size={20} />, roles: ['admin', 'marketer'] },
  { id: 'scheduled-posts', label: 'المنشورات المجدولة', icon: <CalendarClock size={20} />, roles: ['admin', 'marketer'] },
  { id: 'communications', label: 'مناقشات المشاريع', icon: <MessageSquare size={20} />, roles: ['admin', 'designer'] },
  { id: 'whatsapp-inbox', label: 'صندوق الواتساب', icon: <MessageCircle size={20} />, roles: ['admin', 'marketer'] },
  { id: 'files', label: 'الملفات', icon: <File size={20} />, roles: ['admin', 'designer'] },
  { id: 'reports', label: 'التقارير العامة', icon: <BarChart2 size={20} />, roles: ['admin'] },
  { id: 'ai-reports', label: 'تقارير AI', icon: <PieChart size={20} />, roles: ['admin', 'marketer']},
  { id: 'calendar', label: 'التقويم', icon: <Calendar size={20} />, roles: ['admin', 'marketer', 'designer'] },
  { id: 'services', label: 'الخدمات', icon: <Library size={20} />, roles: ['admin'] },
  { id: 'portfolio', label: 'معرض الأعمال', icon: <ImageIcon size={20} />, roles: ['admin'] },
  { id: 'tickets', label: 'تذاكر الدعم', icon: <TicketIcon size={20} />, roles: ['admin'] },
  { id: 'ai-lab', label: 'مختبر الذكاء الاصطناعي', icon: <BrainCircuit size={20} />, roles: ['admin'] },
  { id: 'ai-agents', label: 'الوكلاء الذكاء الاصطناعي', icon: <Cpu size={20} />, roles: ['admin'] },
  { id: 'sql-lab', label: 'مختبر SQL', icon: <TestTubeDiagonal size={20} />, roles: ['admin'] },
  { id: 'database', label: 'مستكشف البيانات', icon: <Database size={20} />, roles: ['admin'] },
  { id: 'team', label: 'إدارة الفريق', icon: <Users size={20} />, roles: ['admin'] },
  { id: 'knowledge-base', label: 'قاعدة المعرفة', icon: <BookOpen size={20} />, roles: ['admin'] },
  { id: 'public-profile', label: 'الملف التعريفي العام', icon: <Globe size={20} />, roles: ['admin'] },
  { id: 'settings', label: 'الإعدادات', icon: <Settings size={20} />, roles: ['admin'] },
];

export const SUPABASE_URL = "https://kcnsubwxwynckntemfqx.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtjbnN1Ynd4d3luY2tudGVtZnF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM5OTQyNDUsImV4cCI6MjA2OTU3MDI0NX0.RBiOLn9cJkf_JOyLs54NHRmllfPTZM1UAFBanZkBYk8";

// API Keys - Use environment variables in production.
export const GREENAPI_INSTANCE_ID = '7103121490';
export const GREENAPI_API_TOKEN = '5302bc690deb405c9bd36048a27167e4c0baaa81616449da9d';
export const SMS_API_KEY = 'afd6ac20a5a87f78f743b256d862aadbb554dab6b3455bf0';
export const SMS_ACCOUNT_ID = 'b37aad';
export const SMS_LICENSE = '234651161';

export const ALL_TABLES = [
    'users', 'services', 'business_profiles', 'orders', 'invoices', 
    'payment_transactions', 'campaigns', 'tasks', 'project_files', 'tickets', 'project_updates', 
    'notifications', 'reports', 'portfolio', 'user_activity', 'design_revisions', 
    'scheduled_posts', 'service_categories', 'audience_segments', 'client_reviews', 
    'blog_posts', 'platform_credentials', 'integrations', 'competitor_analysis', 
    'communications', 'team_members', 'faq_items', 'project_briefs', 'invoice_orders'
];