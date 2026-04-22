/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import BookingWidget from '@/components/BookingWidget';
import SectionIntroBackground from '@/components/SectionIntroBackground';
import PageIntroBackground from '@/components/PageIntroBackground';
import { SectionSkeleton } from '@/components/SkeletonLoader';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('booking', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'Book an Appointment – Online Reservation',
        description:
            'Book your plastic surgery or aesthetic medicine appointment online at Art Medical Center AMC. Secure, fast reservation with our board-certified specialists.',
        canonical: '/rezerwacja',
        keywords: [
            'book appointment',
            'plastic surgery booking',
            'online reservation',
            'rezerwacja wizyty',
            'umów wizytę',
        ],
        locale,
    }, override));
}

export default function BookingPage() {
    return (
        <div className="min-h-screen py-24 px-4 relative overflow-hidden">
            <PageIntroBackground />
            <div className="max-w-4xl mx-auto">
                <section className="relative text-center mb-14">
                    <SectionIntroBackground pageKey="booking" />
                    <div className="relative z-10">
                        <h1 className="text-4xl font-semibold text-[hsl(var(--foreground))] mb-4 font-display tracking-tight">
                            Zarezerwuj wizytę
                        </h1>
                        <p className="text-lg text-[hsl(var(--muted-foreground))] max-w-xl mx-auto tracking-wide leading-relaxed">
                            Wybierz usługę i termin, który Ci odpowiada. Płatność online zapewnia
                            szybką i bezpieczną rezerwację.
                        </p>
                    </div>
                </section>

                <Suspense fallback={<SectionSkeleton rows={6} />}>
                    <BookingWidget />
                </Suspense>
            </div>
        </div>
    );
}
