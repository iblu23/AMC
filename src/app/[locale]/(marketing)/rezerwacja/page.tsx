/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import PageIntroBackground from '@/components/PageIntroBackground';
import SectionIntroBackground from '@/components/SectionIntroBackground';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

const BookingWidget = dynamic(() => import('@/components/BookingWidget'));

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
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
    });
}

export default function RezerwacjaPage() {
    return (
        <div className="min-h-screen py-20 px-4 relative overflow-hidden">
            <PageIntroBackground />
            <div className="max-w-4xl mx-auto">
                <section className="relative text-center mb-12">
                    <SectionIntroBackground pageKey="booking" />
                    <div className="relative z-10">
                        <h1 className="text-4xl font-bold text-gray-900 mb-4">Zarezerwuj wizytę</h1>
                        <p className="text-lg text-gray-600">
                            Wybierz usługę i termin, który Ci odpowiada. Płatność online zapewnia
                            szybką i bezpieczną rezerwację.
                        </p>
                    </div>
                </section>
                <BookingWidget />
            </div>
        </div>
    );
}
