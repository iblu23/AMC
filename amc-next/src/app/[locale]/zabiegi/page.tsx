import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { ProcedureCategoryFilter } from '@/components/procedures/CategoryFilter';

export const revalidate = 1800;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('nav.procedures'),
        description:
            'Zabiegi medycyny estetycznej i chirurgii plastycznej w Art Medical Center Szczecin. Sprawdź naszą ofertę.',
        alternates: {
            canonical: `/${locale}/zabiegi`,
            languages: { pl: '/pl/zabiegi', en: '/en/zabiegi', de: '/de/zabiegi' },
        },
    };
}

export default async function ProceduresPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    let procedures: {
        id: number;
        name: string;
        slug: string;
        category: string | null;
        description: string | null;
        price: number;
        priceText: string | null;
        durationMinutes: number | null;
        imageUrl: string | null;
        isFeatured: number | null;
    }[] = [];

    try {
        procedures = await prisma.procedure.findMany({
            where: { isActive: 1 },
            orderBy: [{ isFeatured: 'desc' }, { category: 'asc' }, { name: 'asc' }],
            select: {
                id: true,
                name: true,
                slug: true,
                category: true,
                description: true,
                price: true,
                priceText: true,
                durationMinutes: true,
                imageUrl: true,
                isFeatured: true,
            },
        });
    } catch {
        // DB may not be available during build
    }

    const categories = [
        ...new Set(procedures.map((p) => p.category).filter(Boolean)),
    ] as string[];

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.procedures')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.procedures')}</h1>
                </div>

                <ProcedureCategoryFilter
                    procedures={procedures}
                    categories={categories}
                />
            </div>
        </main>
    );
}
