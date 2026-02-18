import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { ConsultationForm } from '@/components/contact/ConsultationForm';

export const dynamic = 'force-dynamic';

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('buttons.bookConsultation'),
        description:
            'Umów bezpłatną konsultację w Art Medical Center Szczecin — online lub telefonicznie z naszym specjalistą.',
        alternates: {
            canonical: `/${locale}/konsultacja`,
            languages: {
                pl: '/pl/konsultacja',
                en: '/en/konsultacja',
                de: '/de/konsultacja',
            },
        },
    };
}

export default async function ConsultationPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4 max-w-2xl">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.consultation')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">
                        {t('buttons.bookConsultation')}
                    </h1>
                    <p className="text-muted-foreground mt-4 max-w-lg mx-auto">
                        Umów bezpłatną konsultację online lub telefoniczną z naszym specjalistą.
                    </p>
                </div>

                <ConsultationForm ctaLabel={t('buttons.bookConsultation')} />
            </div>
        </main>
    );
}
