import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';

export const revalidate = 1800;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('nav.pricing'),
        description:
            'Cennik zabiegów medycyny estetycznej i chirurgii plastycznej w Art Medical Center Szczecin.',
        alternates: {
            canonical: `/${locale}/cennik`,
            languages: { pl: '/pl/cennik', en: '/en/cennik', de: '/de/cennik' },
        },
    };
}

export default async function PriceListPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    let procedures: {
        id: number;
        name: string;
        category: string | null;
        price: number;
        priceText: string | null;
        durationMinutes: number | null;
    }[] = [];

    try {
        procedures = await prisma.procedure.findMany({
            where: { isActive: 1 },
            orderBy: [{ category: 'asc' }, { name: 'asc' }],
            select: {
                id: true,
                name: true,
                category: true,
                price: true,
                priceText: true,
                durationMinutes: true,
            },
        });
    } catch {
        // DB may not be available during build
    }

    const grouped = procedures.reduce(
        (acc, proc) => {
            const cat = proc.category || 'Inne';
            if (!acc[cat]) acc[cat] = [];
            acc[cat].push(proc);
            return acc;
        },
        {} as Record<string, typeof procedures>
    );

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4 max-w-4xl">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.pricing')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.pricing')}</h1>
                </div>

                <div className="space-y-12">
                    {Object.entries(grouped).map(([category, procs]) => (
                        <div key={category}>
                            <h2 className="text-2xl font-semibold mb-6 text-primary">
                                {category}
                            </h2>
                            <div className="space-y-3">
                                {procs.map((proc) => (
                                    <div
                                        key={proc.id}
                                        className="flex items-center justify-between p-4 rounded-xl bg-white/40 dark:bg-white/5 border border-border/20 hover:bg-white/60 dark:hover:bg-white/10 transition-colors"
                                    >
                                        <div>
                                            <h3 className="font-semibold">{proc.name}</h3>
                                            {proc.durationMinutes && (
                                                <p className="text-sm text-muted-foreground">
                                                    {proc.durationMinutes} min
                                                </p>
                                            )}
                                        </div>
                                        <span className="text-lg font-bold text-primary whitespace-nowrap ml-4">
                                            {proc.priceText ||
                                                `${proc.price.toLocaleString('pl-PL')} PLN`}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
