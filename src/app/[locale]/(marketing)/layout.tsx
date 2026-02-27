import LandingHeader from '@/components/LandingHeader';
import { SafePremiumBackground } from '@/components/SafePremiumBackground';
import MarketingShell from './_shell';

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
    const currentYear = new Date().getFullYear();

    return (
        <div className="min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
            <SafePremiumBackground />
            <LandingHeader />
            <main id="main-content" tabIndex={-1} className="relative z-10">
                {children}
            </main>
            <MarketingShell year={currentYear} />
        </div>
    );
}
