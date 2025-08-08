import React, { useState, useEffect, useMemo } from 'react';
import { Button } from './common/Button';
import { Input } from './common/Input';
import { supabase } from '../services/supabaseClient';
import { AppData, PublicProfileSettings, Ticket } from '../types';
import { NotificationData } from './common/Notification';
import { Loader, Star, ArrowLeft, Sparkles, Quote, Send, Phone, Mail, CheckCircle } from 'lucide-react';

interface PublicProfileViewProps {
    appData: AppData;
    onExit: () => void;
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    createDbNotification: (message: string) => Promise<void>;
}

const defaultSettings: PublicProfileSettings = {
    isEnabled: false,
    headline: "Welcome",
    subheading: "Your creative partner.",
    featuredServices: [],
    featuredPortfolio: [],
    featuredReviews: [],
};

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({ appData, onExit, addNotification, createDbNotification }) => {
    const [settings, setSettings] = useState<PublicProfileSettings>(defaultSettings);
    const [contactName, setContactName] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [contactMessage, setContactMessage] = useState('');
    const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');

    useEffect(() => {
        const savedSettings = localStorage.getItem('publicProfileSettings');
        if (savedSettings) {
            setSettings(JSON.parse(savedSettings));
        }
    }, []);
    
    const featuredServices = useMemo(() => appData.services.filter(s => settings.featuredServices.includes(s.id)), [appData.services, settings.featuredServices]);
    const featuredPortfolio = useMemo(() => appData.portfolio.filter(p => settings.featuredPortfolio.includes(p.id)), [appData.portfolio, settings.featuredPortfolio]);
    const featuredReviews = useMemo(() => appData.reviews.filter(r => settings.featuredReviews.includes(r.id)), [appData.reviews, settings.featuredReviews]);

    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
        e.preventDefault();
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleContactSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!contactName || !contactEmail || !contactMessage) {
            addNotification({ message: 'الرجاء ملء حقول الاسم، البريد الإلكتروني، والرسالة.', type: 'error' });
            return;
        }
        setFormStatus('submitting');
        
        const newTicket: Partial<Ticket> = {
            subject: `استفسار من الصفحة العامة: ${contactName}`,
            description: `الاسم: ${contactName}\nالبريد: ${contactEmail}\nالهاتف: ${contactPhone || 'لم يحدد'}\n\nالرسالة:\n${contactMessage}`,
            status: 'open',
            priority: 'medium'
        };

        const { error } = await supabase.from('tickets').insert(newTicket);
        if (error) {
            addNotification({ message: `خطأ في إرسال الرسالة: ${error.message}`, type: 'error' });
            setFormStatus('idle');
        } else {
            addNotification({ message: 'شكراً لتواصلك! سنرد عليك قريباً.', type: 'success' });
            await createDbNotification(`استفسار جديد من صفحتك العامة من ${contactName}.`);
            setFormStatus('submitted');
        }
    };

    if (!settings.isEnabled) {
        return (
             <div className="min-h-screen bg-background text-text-primary flex flex-col items-center justify-center text-center p-8">
                <h1 className="text-4xl font-bold text-red-500">الصفحة معطلة</h1>
                <p className="mt-4 text-text-secondary">هذه الصفحة غير متاحة للعرض حالياً.</p>
                <Button onClick={onExit} className="mt-8"><ArrowLeft size={16} className="ms-2" /> العودة إلى لوحة التحكم</Button>
            </div>
        )
    }

    const Section = ({ title, children, id }: { title: string, children: React.ReactNode, id: string }) => (
        <section id={id} className="py-16 md:py-24">
            <h2 className="text-3xl md:text-4xl font-bold text-center text-white mb-12">{title}</h2>
            {children}
        </section>
    );

    return (
        <div className="min-h-screen bg-background text-text-primary font-sans">
            <nav className="sticky top-0 bg-container/80 backdrop-blur-lg border-b border-border-color z-50">
                <div className="container mx-auto px-6 py-3 flex justify-between items-center">
                    <div className="font-bold text-lg text-white flex items-center gap-2">
                        <Sparkles className="text-primary-400" />
                        <span>EhabGM</span>
                    </div>
                    <div className="hidden md:flex items-center gap-6 text-sm">
                        {featuredServices.length > 0 && <a href="#services" onClick={e => handleNavClick(e, 'services')} className="text-text-secondary hover:text-white transition-colors">الخدمات</a>}
                        {featuredPortfolio.length > 0 && <a href="#portfolio" onClick={e => handleNavClick(e, 'portfolio')} className="text-text-secondary hover:text-white transition-colors">أعمالنا</a>}
                        {featuredReviews.length > 0 && <a href="#reviews" onClick={e => handleNavClick(e, 'reviews')} className="text-text-secondary hover:text-white transition-colors">آراء العملاء</a>}
                        <a href="#contact" onClick={e => handleNavClick(e, 'contact')} className="text-text-secondary hover:text-white transition-colors">تواصل معنا</a>
                    </div>
                    <a href="#contact" onClick={e => handleNavClick(e, 'contact')} className="hidden md:inline-block px-4 py-2 text-sm bg-primary-600 text-white rounded-full hover:bg-primary-700 transition-colors">
                        ابدأ مشروعك
                    </a>
                </div>
            </nav>

            <header id="home" className="py-24 md:py-32 text-center relative bg-grid-pattern">
                 <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background"></div>
                 <div className="container mx-auto px-6 relative">
                    <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-tight drop-shadow-lg">{settings.headline}</h1>
                    <p className="mt-4 text-lg md:text-xl text-text-secondary max-w-3xl mx-auto">{settings.subheading}</p>
                     <a href="#contact" onClick={e => handleNavClick(e, 'contact')} className="mt-8 inline-block px-8 py-3 text-base bg-primary-600 text-white rounded-full hover:bg-primary-700 transition-transform hover:scale-105 shadow-lg shadow-primary-900/50">
                        اطلب خدمتك الآن
                    </a>
                </div>
            </header>

            <main className="container mx-auto px-6">
                {featuredServices.length > 0 && (
                     <Section title="خدماتنا المميزة" id="services">
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {featuredServices.map(service => (
                                <div key={service.id} className="bg-container p-6 rounded-xl border border-border-color transform hover:-translate-y-2 transition-transform duration-300 shadow-lg hover:shadow-primary-900/30">
                                    <h3 className="text-xl font-bold text-white mb-2">{service.service_name}</h3>
                                    <p className="text-text-secondary mb-4 flex-grow">{service.description}</p>
                                    <div className="text-lg font-bold text-primary-400">يبدأ من {service.base_price} ج.م</div>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {featuredPortfolio.length > 0 && (
                    <Section title="من أعمالنا" id="portfolio">
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                             {featuredPortfolio.map(item => (
                                <div key={item.id} className="group relative overflow-hidden rounded-xl border border-border-color">
                                    <img src={item.image_url} alt={item.title} className="w-full h-80 object-cover transition-transform duration-300 group-hover:scale-110" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                                        <h3 className="text-lg font-bold text-white">{item.title}</h3>
                                        <p className="text-sm text-gray-300">{item.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>
                )}

                {featuredReviews.length > 0 && (
                    <Section title="آراء عملائنا" id="reviews">
                         <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {featuredReviews.map(review => {
                                const user = appData.users.find(u => u.id === review.user_id);
                                return (
                                    <div key={review.id} className="bg-container p-6 rounded-xl border border-border-color flex flex-col">
                                        <Quote className="w-10 h-10 text-primary-500 mb-4" />
                                        <p className="text-text-secondary italic mb-4 flex-grow">"{review.comment}"</p>
                                        <div className="flex items-center justify-between">
                                            <p className="font-bold text-white">{user?.name}</p>
                                            <div className="flex">
                                                {[...Array(5)].map((_, i) => <Star key={i} className={`h-5 w-5 ${i < review.rating ? 'text-yellow-400' : 'text-gray-600'}`} fill="currentColor" />)}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Section>
                )}

                <Section title="ابدأ مشروعك معنا" id="contact">
                    <div className="bg-container border border-border-color rounded-2xl p-8 md:p-12 max-w-2xl mx-auto">
                         {formStatus === 'submitted' ? (
                            <div className="text-center">
                                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                                <h3 className="text-2xl font-bold text-white">تم استلام رسالتك بنجاح!</h3>
                                <p className="text-text-secondary mt-2">شكراً لاهتمامك، سنتواصل معك في أقرب وقت ممكن.</p>
                            </div>
                         ) : (
                            <>
                                <h3 className="text-2xl font-bold text-center text-white mb-2">هل لديك فكرة مشروع؟</h3>
                                <p className="text-center text-text-secondary mb-8">املأ النموذج وسيقوم فريقنا بالتواصل معك.</p>
                                <form onSubmit={handleContactSubmit} className="space-y-4">
                                     <div>
                                        <label htmlFor="name" className="sr-only">الاسم</label>
                                        <Input id="name" type="text" placeholder="الاسم بالكامل" value={contactName} onChange={e => setContactName(e.target.value)} required />
                                     </div>
                                     <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="email" className="sr-only">البريد الإلكتروني</label>
                                            <Input id="email" type="email" placeholder="البريد الإلكتروني" value={contactEmail} onChange={e => setContactEmail(e.target.value)} required />
                                        </div>
                                        <div>
                                             <label htmlFor="phone" className="sr-only">رقم الهاتف</label>
                                            <Input id="phone" type="tel" placeholder="رقم الهاتف (اختياري)" value={contactPhone} onChange={e => setContactPhone(e.target.value)} />
                                        </div>
                                     </div>
                                     <div>
                                        <label htmlFor="message" className="sr-only">رسالتك</label>
                                        <textarea id="message" placeholder="اشرح فكرة مشروعك..." value={contactMessage} onChange={e => setContactMessage(e.target.value)} required className="w-full bg-background border border-border-color rounded-lg py-2 px-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 h-32 resize-none"></textarea>
                                     </div>
                                    <Button type="submit" className="w-full !py-3 !text-base" disabled={formStatus === 'submitting'}>
                                        {formStatus === 'submitting' ? <Loader size={20} className="animate-spin" /> : <><Send size={16} className="ms-2"/> أرسل الآن وابدأ مشروعك</>}
                                    </Button>
                                </form>
                            </>
                        )}
                    </div>
                </Section>
            </main>

            <footer className="mt-20 py-8 text-center text-text-secondary border-t border-border-color/50">
                 &copy; {new Date().getFullYear()} EhabGM. كل الحقوق محفوظة.
            </footer>
            
             <Button onClick={onExit} className="!fixed bottom-5 left-5 z-50 !rounded-full !p-3 shadow-lg bg-container/50 backdrop-blur-sm hover:bg-container">
                 <ArrowLeft size={20} />
             </Button>
        </div>
    );
};