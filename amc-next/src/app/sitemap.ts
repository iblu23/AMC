import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

const BASE_URL = 'https://artmedicalcenter.pl';
const LOCALES = ['pl', 'en', 'de'] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticPages = [
        { path: '', changeFreq: 'weekly' as const, priority: 1.0 },
        { path: '/zabiegi', changeFreq: 'monthly' as const, priority: 0.9 },
        { path: '/zespol', changeFreq: 'monthly' as const, priority: 0.8 },
        { path: '/aktualnosci', changeFreq: 'weekly' as const, priority: 0.8 },
        { path: '/cennik', changeFreq: 'monthly' as const, priority: 0.8 },
        { path: '/galeria', changeFreq: 'monthly' as const, priority: 0.7 },
        { path: '/kontakt', changeFreq: 'monthly' as const, priority: 0.7 },
        { path: '/nasze-centrum', changeFreq: 'monthly' as const, priority: 0.7 },
        { path: '/dla-pacjentow', changeFreq: 'monthly' as const, priority: 0.7 },
        { path: '/rezerwacja', changeFreq: 'monthly' as const, priority: 0.8 },
        { path: '/konsultacja', changeFreq: 'monthly' as const, priority: 0.8 },
    ];

    const staticEntries = LOCALES.flatMap((locale) =>
        staticPages.map((page) => ({
            url: `${BASE_URL}/${locale}${page.path}`,
            lastModified: new Date(),
            changeFrequency: page.changeFreq,
            priority: page.priority,
            alternates: {
                languages: {
                    ...Object.fromEntries(
                        LOCALES.map((l) => [l, `${BASE_URL}/${l}${page.path}`])
                    ),
                    'x-default': `${BASE_URL}/pl${page.path}`,
                },
            },
        }))
    );

    // Dynamic: news articles
    let newsEntries: MetadataRoute.Sitemap = [];
    try {
        const news = await prisma.news.findMany({
            where: { isPublished: 1 },
            select: { slug: true, updatedAt: true },
        });

        newsEntries = LOCALES.flatMap((locale) =>
            news.map((article) => ({
                url: `${BASE_URL}/${locale}/aktualnosci/${article.slug}`,
                lastModified: article.updatedAt || new Date(),
                changeFrequency: 'weekly' as const,
                priority: 0.7,
                alternates: {
                    languages: {
                        ...Object.fromEntries(
                            LOCALES.map((l) => [
                                l,
                                `${BASE_URL}/${l}/aktualnosci/${article.slug}`,
                            ])
                        ),
                        'x-default': `${BASE_URL}/pl/aktualnosci/${article.slug}`,
                    },
                },
            }))
        );
    } catch {
        // DB may not be available during build
    }

    // Dynamic: procedures
    let procedureEntries: MetadataRoute.Sitemap = [];
    try {
        const procedures = await prisma.procedure.findMany({
            where: { isActive: 1 },
            select: { slug: true, updatedAt: true },
        });

        procedureEntries = LOCALES.flatMap((locale) =>
            procedures.map((proc) => ({
                url: `${BASE_URL}/${locale}/zabiegi/${proc.slug}`,
                lastModified: proc.updatedAt || new Date(),
                changeFrequency: 'monthly' as const,
                priority: 0.8,
                alternates: {
                    languages: {
                        ...Object.fromEntries(
                            LOCALES.map((l) => [
                                l,
                                `${BASE_URL}/${l}/zabiegi/${proc.slug}`,
                            ])
                        ),
                        'x-default': `${BASE_URL}/pl/zabiegi/${proc.slug}`,
                    },
                },
            }))
        );
    } catch {
        // DB may not be available during build
    }

    return [...staticEntries, ...newsEntries, ...procedureEntries];
}
