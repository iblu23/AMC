import LandingHeader from '@/components/header/LandingHeaderServer';
import { SafePremiumBackground } from '@/components/SafePremiumBackground';
import { BrowserEngineGlassManager } from '@/components/performance/BrowserEngineGlassManager';
import { DeferredStylesLoader } from '@/components/performance/DeferredStyles';
import { IntentPrefetchManager } from '@/components/performance/IntentPrefetchManager';
import { Providers } from '../../providers';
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
        <Providers enableQueryClient={false}>
            <div className="relative isolate min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300">
                <BrowserEngineGlassManager />
                <IntentPrefetchManager />
                <SafePremiumBackground />
                <div className="relative z-10">
                    <LandingHeader />
                    <main id="main-content" tabIndex={-1} className="relative z-10">
                        {children}
                    </main>
                    {modal}
                    <MarketingShell year={currentYear} />
                </div>
                <DeferredStylesLoader />
            </div>
        </Providers>
    );
}