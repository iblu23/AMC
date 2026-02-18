import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { FaqJsonLd, BreadcrumbJsonLd } from '@/components/SeoSchemas';

export const revalidate = 86400;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return buildPageMetadata({
        locale,
        path: '/dla-pacjentow',
        title: t('seo.forPatients.title'),
        description: t('seo.forPatients.description'),
        keywords: t('seo.forPatients.keywords'),
    });
}

const FAQ_KEYS = ['prep', 'recovery', 'stay', 'finance', 'safety'] as const;

export default async function ForPatientsPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    const faqItems = FAQ_KEYS.map((key) => ({
        question: t(`seo.faq.${key}.q`),
        answer: t(`seo.faq.${key}.a`),
    }));

    const breadcrumbs = [
        { name: t('nav.home'), url: `/${locale}` },
        { name: t('nav.patients'), url: `/${locale}/dla-pacjentow` },
    ];

    return (
        <main className="relative z-10 py-20">
            <BreadcrumbJsonLd items={breadcrumbs} />
            <FaqJsonLd items={faqItems} />

            <div className="container mx-auto px-4 max-w-4xl">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.patients')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.patients')}</h1>
                </div>

                <div className="space-y-8">
                    {faqItems.map((item) => (
                        <details
                            key={item.question}
                            className="panel-glass-hover rounded-2xl border border-border/30 group"
                            open
                        >
                            <summary className="p-8 cursor-pointer list-none flex items-center justify-between">
                                <h2 className="text-xl font-semibold text-primary pr-4">
                                    {item.question}
                                </h2>
                                <span className="text-muted-foreground group-open:rotate-180 transition-transform flex-shrink-0">
                                    ▼
                                </span>
                            </summary>
                            <div className="px-8 pb-8 -mt-2">
                                <p className="text-muted-foreground leading-relaxed">
                                    {item.answer}
                                </p>
                            </div>
                        </details>
                    ))}
                </div>
            </div>
        </main>
    );
}
