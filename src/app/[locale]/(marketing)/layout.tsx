import LandingHeader from '@/components/LandingHeader';
import { SafePremiumBackground } from '@/components/SafePremiumBackground';
import { PageTransitionOrchestrator } from '@/components/motion/PageTransitionOrchestrator';
import { SharedElement } from '@/components/motion/SharedElement';
import MarketingShell from './_shell';

export default async function MarketingLayout({
    children,
    modal,
}: {
    children: React.ReactNode;
    modal: React.ReactNode;
}) {
    const currentYear = new Date().getFullYear();

    return (
        <div className="min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
            <SafePremiumBackground />
            <LandingHeader />
            <main id="main-content" tabIndex={-1} className="relative z-10">
                <PageTransitionOrchestrator segment="marketing">
                    <SharedElement layoutId="marketing-main-content">{children}</SharedElement>
                </PageTransitionOrchestrator>
            </main>
            {modal}
            <MarketingShell year={currentYear} />
        </div>
    );
}
