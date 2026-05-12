import PageIntroBackground from '@/components/PageIntroBackground';
import { BookingWidgetSkeleton } from './_components/BookingWidgetSkeleton';

/**
 * Consultation route skeleton — applies to both /konsultacja and the
 * /konsultacje redirect target. The CTA in the landing header points at
 * `/konsultacje`, which 308s to `/konsultacja`; this skeleton renders the
 * moment Next.js commits the segment, before `ConsultationPage` hydrates.
 *
 * BookingWidgetSkeleton mirrors the exact DOM structure of ConsultationShell:
 *   top-bar accent → header panel → 3 doctor rows → CTA + selected-doctor grid
 */
export default function ConsultationLoading() {
    return (
        <div
            className="bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="konsultacja"
        >
            <PageIntroBackground />
            <div className="min-h-screen pt-32 pb-20 px-4 bg-transparent relative overflow-hidden">
                <div className="max-w-4xl mx-auto">
                    <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                        <div className="luxury-loader-block h-11 w-[58%] max-w-xs rounded-xl" aria-hidden="true" />
                    </section>
                    <BookingWidgetSkeleton />
                </div>
            </div>
        </div>
    );
}
