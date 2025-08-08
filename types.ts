// Based on the Supabase schema

export type Page = 
  'dashboard' | 
  'crm' | 
  'services' |
  'orders' |
  'campaigns' | 
  'tasks' | 
  'invoices' | 
  'files' | 
  'reports' | 
  'database' | 
  'sql-lab' | 
  'settings' |
  'tickets' |
  'scheduled-posts' |
  'calendar' |
  'team' |
  'portfolio' |
  'ai-reports' |
  'client-dashboard' |
  'client-detail' |
  'knowledge-base' |
  'public-profile' |
  'analytics' |
  'communications' |
  'ai-lab' |
  'ai-agents' |
  'search-results' |
  'whatsapp-inbox';

export type UserRole = 'admin' | 'marketer' | 'designer';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface User {
  id: string; // uuid
  name: string | null;
  email: string | null;
  phone_number: string | null;
  whatsapp_number: string | null;
  role: 'client' | 'admin' | 'marketer' | 'designer';
  is_active: boolean;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface ServiceCategory {
  id: string; // uuid
  category_name: string;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface Service {
  id: string; // uuid
  service_name: string;
  description: string | null;
  base_price: number;
  is_active: boolean;
  category_id: string | null; // uuid
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface ProjectBrief {
  id: string; // uuid
  user_id: string; // uuid
  title: string;
  description: string | null;
  attachments_urls: string[] | null; // ARRAY
  created_at: string; // timestamptz
}

export interface Order {
  id: string; // uuid
  user_id: string; // uuid
  service_id: string; // uuid
  project_brief_id: string | null; // uuid
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'on_hold';
  notes: string | null;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface InvoiceItem {
  id: string; 
  description: string;
  quantity: number;
  unit_price: number;
}

export interface Invoice {
  id: string; // uuid
  user_id: string; // uuid
  amount: number;
  status: 'draft' | 'unpaid' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled';
  issue_date: string; // timestamptz
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export type InvoiceWithDetails = Invoice & {
    payments: PaymentTransaction[];
    orders: Order[];
}

export interface InvoiceOrder {
    invoice_id: string; // uuid
    order_id: string; // uuid
    created_at: string; // timestamptz
}

export interface Campaign {
  id: string; // uuid
  order_id: string; // uuid
  invoice_id: string | null; // uuid
  platform: 'Facebook' | 'Instagram' | 'Google' | 'TikTok' | 'YouTube' | 'LinkedIn' | string;
  budget: number | null;
  start_date: string | null; // timestamptz
  end_date: string | null; // timestamptz
  status: 'draft' | 'active' | 'completed' | 'paused' | 'archived';
  goals: string | null;
  audience: any | null; // jsonb
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface Task {
  id: string; // uuid
  order_id: string; // uuid
  task_name: string;
  task_description: string | null;
  status: 'to_do' | 'in_progress' | 'in_review' | 'done';
  assigned_to: string | null; // uuid
  due_date: string | null; // timestamptz
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export type GeneratedTask = {
  task_name: string;
  task_description: string;
};

export interface Ticket {
  id: string; // uuid
  user_id: string | null; // uuid
  subject: string;
  description: string;
  status: 'open' | 'in_progress' | 'closed' | 'resolved';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface ScheduledPost {
    id: string; // uuid
    campaign_id: string | null;
    content_text: string | null;
    image_url: string | null;
    post_platform: string;
    schedule_time: string; // timestamptz
    status: 'draft' | 'scheduled' | 'posted' | 'failed';
    created_at: string; // timestamptz
}

export interface ProjectFile {
  id: string; // uuid
  order_id: string; // uuid
  file_url: string;
  file_name: string | null;
  file_type: string | null;
  description: string | null;
  uploaded_at: string; // timestamptz
}

export interface Notification {
  id: string; // uuid
  user_id: string; // uuid
  message: string | null;
  is_read: boolean;
  created_at: string; // timestamptz
}

export interface Report {
  id: string; // uuid
  order_id: string; // uuid
  title: string | null;
  analysis_text: string | null;
  analysis_data: any | null; // jsonb
  image_url: string | null;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
  created_by: string; // uuid
}

export interface PaymentTransaction {
  id: string; // uuid
  invoice_id: string; // uuid
  amount: number;
  payment_method: string;
  transaction_id: string | null;
  transaction_date: string; // timestamptz
  created_at: string; // timestamptz
}

export interface ClientReview {
  id: string; // uuid
  user_id: string; // uuid
  service_id: string; // uuid
  rating: number; // 1-5
  comment: string | null;
  created_at: string; // timestamptz
  services?: {
    service_name: string;
  };
}

export interface BusinessProfile {
    id: string; // uuid
    user_id: string; // uuid
    company_name: string | null;
    page_link: string | null;
    keywords: string[] | null; // ARRAY
    hashtags: string[] | null; // ARRAY
    created_at: string; // timestamptz
    updated_at: string; // timestamptz
}

export interface Portfolio {
  id: string; // uuid
  title: string;
  description: string | null;
  image_url: string;
  service_id: string | null; // uuid
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
  services?: {
    service_name: string;
  };
}

export interface UserActivity {
  id: string; // uuid
  user_id: string; // uuid
  activity_type: 'call' | 'meeting' | 'note' | string;
  activity_details: {
    note: string;
  };
  created_at: string; // timestamptz
}

export interface FaqItem {
  id: string; // uuid
  question: string;
  answer: string;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

// --- Additional table types based on schema ---
export interface ProjectUpdate {
  id: string; // uuid
  order_id: string; // uuid
  update_text: string | null;
  status: string | null;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface DesignRevision {
  id: string; // uuid
  order_id: string; // uuid
  revision_number: number | null;
  feedback: string | null;
  file_url: string | null;
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
}

export interface AudienceSegment {
  id: string; // uuid
  user_id: string | null; // uuid
  name: string;
  definition: Json | null; // jsonb
  created_at: string; // timestamptz
}

export interface BlogPost {
  id: string; // uuid
  title: string;
  content: string;
  author_id: string | null; // uuid
  created_at: string; // timestamptz
  updated_at: string; // timestamptz
  is_published: boolean;
}

export interface PlatformCredential {
  id: string; // uuid
  user_id: string | null; // uuid
  platform: string;
  access_token: string | null;
  account_id: string | null;
  created_at: string; // timestamptz
}

export interface Integration {
  id: string; // uuid
  user_id: string | null; // uuid
  tool_name: string;
  api_key: string | null;
  status: string | null;
  created_at: string; // timestamptz
}

export interface CompetitorAnalysis {
  id: string; // uuid
  user_id: string | null; // uuid
  analysis_date: string | null; // date
  competitor_name: string | null;
  report_data: Json | null; // jsonb
  created_at: string; // timestamptz
}

export interface Communication {
  id: string; // uuid
  order_id: string; // uuid
  sender_role: string;
  message: string;
  created_at: string; // timestamptz
}

export interface TeamMember {
  id: string; // uuid
  user_id: string; // uuid
  specialization: string | null;
}
// --- End additional table types ---


// --- Public Profile Settings ---
export interface PublicProfileSettings {
  isEnabled: boolean;
  headline: string;
  subheading: string;
  featuredServices: string[]; // array of service IDs
  featuredPortfolio: string[]; // array of portfolio IDs
  featuredReviews: string[]; // array of review IDs
}
// --- End Public Profile Settings ---

// --- App Data Structure ---
export interface AppData {
    users: User[];
    campaigns: Campaign[];
    orders: Order[];
    tasks: Task[];
    businessProfiles: BusinessProfile[];
    invoices: InvoiceWithDetails[];
    files: ProjectFile[];
    reviews: ClientReview[];
    services: Service[];
    tickets: Ticket[];
    scheduledPosts: ScheduledPost[];
    portfolio: Portfolio[];
    reports: Report[];
    userActivity: UserActivity[];
    dbNotifications: Notification[];
    faqItems: FaqItem[];
    communications: Communication[];
}

export interface FinancialForecast {
    forecast: number;
    analysis: string;
}
// --- End App Data Structure ---

// --- Command Palette Types ---
export interface Command {
  id: string;
  title: string;
  category: string;
  icon: React.ReactNode;
  action: () => void;
  keywords?: string;
}
// --- End Command Palette Types ---

export interface Database {
  public: {
    Tables: {
      users: { Row: User; Insert: Partial<User>; Update: Partial<User>; };
      services: { Row: Service; Insert: Partial<Service>; Update: Partial<Service>; };
      business_profiles: { Row: BusinessProfile; Insert: Partial<BusinessProfile>; Update: Partial<BusinessProfile>; };
      orders: { Row: Order; Insert: Partial<Order>; Update: Partial<Order>; };
      invoices: { Row: Invoice; Insert: Partial<Invoice>; Update: Partial<Invoice>; };
      payment_transactions: { Row: PaymentTransaction; Insert: Partial<PaymentTransaction>; Update: Partial<PaymentTransaction>; };
      campaigns: { Row: Campaign; Insert: Partial<Campaign>; Update: Partial<Campaign>; };
      tasks: { Row: Task; Insert: Partial<Task>; Update: Partial<Task>; };
      project_files: { Row: ProjectFile; Insert: Partial<ProjectFile>; Update: Partial<ProjectFile>; };
      tickets: { Row: Ticket; Insert: Partial<Ticket>; Update: Partial<Ticket>; };
      scheduled_posts: { Row: ScheduledPost; Insert: Partial<ScheduledPost>; Update: Partial<ScheduledPost>; };
      client_reviews: { Row: ClientReview; Insert: Partial<ClientReview>; Update: Partial<ClientReview>; };
      invoice_orders: { Row: InvoiceOrder; Insert: Partial<InvoiceOrder>; Update: Partial<InvoiceOrder>; };
      project_briefs: { Row: ProjectBrief; Insert: Partial<ProjectBrief>; Update: Partial<ProjectBrief>; };
      reports: { Row: Report; Insert: Partial<Report>; Update: Partial<Report>; };
      notifications: { Row: Notification; Insert: Partial<Notification>; Update: Partial<Notification>; };
      service_categories: { Row: ServiceCategory; Insert: Partial<ServiceCategory>; Update: Partial<ServiceCategory>; };
      portfolio: { Row: Portfolio; Insert: Partial<Portfolio>; Update: Partial<Portfolio>; };
      user_activity: { Row: UserActivity; Insert: Partial<UserActivity>; Update: Partial<UserActivity>; };
      faq_items: { Row: FaqItem; Insert: Partial<FaqItem>; Update: Partial<FaqItem>; };
      project_updates: { Row: ProjectUpdate; Insert: Partial<ProjectUpdate>; Update: Partial<ProjectUpdate>; };
      design_revisions: { Row: DesignRevision; Insert: Partial<DesignRevision>; Update: Partial<DesignRevision>; };
      audience_segments: { Row: AudienceSegment; Insert: Partial<AudienceSegment>; Update: Partial<AudienceSegment>; };
      blog_posts: { Row: BlogPost; Insert: Partial<BlogPost>; Update: Partial<BlogPost>; };
      platform_credentials: { Row: PlatformCredential; Insert: Partial<PlatformCredential>; Update: Partial<PlatformCredential>; };
      integrations: { Row: Integration; Insert: Partial<Integration>; Update: Partial<Integration>; };
      competitor_analysis: { Row: CompetitorAnalysis; Insert: Partial<CompetitorAnalysis>; Update: Partial<CompetitorAnalysis>; };
      communications: { Row: Communication; Insert: Partial<Communication>; Update: Partial<Communication>; };
      team_members: { Row: TeamMember; Insert: Partial<TeamMember>; Update: Partial<TeamMember>; };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      execute_sql: {
        Args: {
          query_string: string;
        };
        Returns: any;
      };
    };
  };
}


export interface NavItem {
    id: Page;
    label: string;
    icon: React.ReactNode;
    roles?: UserRole[];
}