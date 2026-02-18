'use client';

import { useEffect, useState, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import {
    Users,
    FileText,
    Calendar,
    Settings,
    BarChart3,
    Image,
    MessageSquare,
    UserCheck,
    Stethoscope,
    Palette,
    Star,
} from 'lucide-react';

const StaffManager = lazy(() => import('./StaffManager'));
const ProceduresManager = lazy(() => import('./ProceduresManager'));
const NewsManager = lazy(() => import('./NewsManager'));
const BookingsManager = lazy(() => import('./BookingsManager'));
const GalleryManager = lazy(() => import('./GalleryManager'));
const ChatbotManager = lazy(() => import('./ChatbotManager'));
const PatientsManager = lazy(() => import('./PatientsManager'));
const SettingsManager = lazy(() => import('./SettingsManager'));
const DashboardOverview = lazy(() => import('./DashboardOverview'));
const TestimonialsManager = lazy(() => import('./TestimonialsManager'));

interface AdminUser {
    id: number;
    email: string;
    name: string;
    role: string;
}

const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'staff', label: 'Zespół', icon: Users },
    { id: 'procedures', label: 'Zabiegi', icon: Stethoscope },
    { id: 'news', label: 'Aktualności', icon: FileText },
    { id: 'bookings', label: 'Rezerwacje', icon: Calendar },
    { id: 'patients', label: 'Pacjenci', icon: UserCheck },
    { id: 'gallery', label: 'Galeria', icon: Image },
    { id: 'testimonials', label: 'Opinie', icon: Star },
    { id: 'chatbot', label: 'AI Chatbot', icon: MessageSquare },
    { id: 'settings', label: 'Ustawienia', icon: Settings },
];

function ManagerFallback() {
    return (
        <div className="flex items-center justify-center h-64">
            <div className="animate-pulse text-muted-foreground">Ładowanie...</div>
        </div>
    );
}

export default function AdminShell() {
    const router = useRouter();
    const [user, setUser] = useState<AdminUser | null>(null);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('admin_token');
        if (!token) {
            router.push('/admin/login');
            return;
        }
        fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setUser(d.data);
                else {
                    localStorage.removeItem('admin_token');
                    router.push('/admin/login');
                }
            })
            .catch(() => router.push('/admin/login'));
    }, [router]);

    const handleLogout = () => {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
    };

    if (!user)
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="animate-pulse text-muted-foreground">Ładowanie...</div>
            </div>
        );

    const getToken = () => localStorage.getItem('admin_token') || '';

    return (
        <div className="flex h-screen bg-background">
            {/* Sidebar */}
            <aside
                className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-white/80 dark:bg-white/5 border-r border-border/20 flex flex-col transition-all duration-300`}
            >
                <div className="p-4 border-b border-border/20 flex items-center justify-between">
                    {sidebarOpen && (
                        <div>
                            <h1 className="text-lg font-bold text-primary">AMC Admin</h1>
                            <p className="text-xs text-muted-foreground mt-1">{user.name}</p>
                        </div>
                    )}
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-1 rounded hover:bg-muted/50 text-muted-foreground"
                    >
                        <Palette className="w-4 h-4" />
                    </button>
                </div>
                <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/50'}`}
                            >
                                <Icon className="w-4 h-4 flex-shrink-0" />
                                {sidebarOpen && <span>{tab.label}</span>}
                            </button>
                        );
                    })}
                </nav>
                <div className="p-2 border-t border-border/20">
                    <button
                        onClick={handleLogout}
                        className="w-full px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                    >
                        {sidebarOpen ? 'Wyloguj się' : '→'}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                <div className="p-6 max-w-7xl mx-auto">
                    <Suspense fallback={<ManagerFallback />}>
                        {activeTab === 'dashboard' && <DashboardOverview token={getToken()} />}
                        {activeTab === 'staff' && <StaffManager token={getToken()} />}
                        {activeTab === 'procedures' && <ProceduresManager token={getToken()} />}
                        {activeTab === 'news' && <NewsManager token={getToken()} />}
                        {activeTab === 'bookings' && <BookingsManager token={getToken()} />}
                        {activeTab === 'patients' && <PatientsManager token={getToken()} />}
                        {activeTab === 'gallery' && <GalleryManager token={getToken()} />}
                        {activeTab === 'testimonials' && <TestimonialsManager token={getToken()} />}
                        {activeTab === 'chatbot' && <ChatbotManager token={getToken()} />}
                        {activeTab === 'settings' && <SettingsManager token={getToken()} />}
                    </Suspense>
                </div>
            </main>
        </div>
    );
}
