import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { buildPageMetadata } from '@/lib/seo';
import { BookingFormClient } from '@/components/booking/BookingFormClient';

export const dynamic = 'force-dynamic';

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return buildPageMetadata({
        locale,
        path: '/rezerwacja',
        title: t('seo.booking.title'),
        description: t('seo.booking.description'),
        keywords: t('seo.booking.keywords'),
    });
}

export default async function BookingPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    let services: {
        id: number;
        name: string;
        price: number;
        durationMinutes: number | null;
    }[] = [];

    try {
        services = await prisma.service.findMany({
            where: { isActive: 1 },
            orderBy: { name: 'asc' },
            select: {
                id: true,
                name: true,
                price: true,
                durationMinutes: true,
            },
        });
    } catch {
        // DB may not be available during build
    }

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4 max-w-2xl">
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-5xl font-semibold">
                        {t('buttons.bookAppointment')}
                    </h1>
                </div>

                <BookingFormClient
                    services={services}
                    submitLabel={t('buttons.bookAppointment')}
                />
            </div>
        </main>
    );
}
