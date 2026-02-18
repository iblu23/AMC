import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import { buildPageMetadata } from '@/lib/seo';

export const revalidate = 1800;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return buildPageMetadata({
        locale,
        path: '/galeria',
        title: t('seo.gallery.title'),
        description: t('seo.gallery.description'),
        keywords: t('seo.gallery.keywords'),
    });
}

export default async function GalleryPage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    let sections: {
        sectionKey: string;
        title: string;
        description: string | null;
        photos: {
            id: number;
            url: string;
            altText: string | null;
        }[];
    }[] = [];

    try {
        sections = await prisma.gallerySection.findMany({
            where: { isActive: 1 },
            orderBy: { orderIndex: 'asc' },
            select: {
                sectionKey: true,
                title: true,
                description: true,
                photos: {
                    orderBy: { orderIndex: 'asc' },
                    select: {
                        id: true,
                        url: true,
                        altText: true,
                    },
                },
            },
        });
    } catch {
        // DB may not be available during build
    }

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.gallery')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.gallery')}</h1>
                </div>

                <div className="space-y-16">
                    {sections.map((section) => (
                        <div key={section.sectionKey}>
                            <h2 className="text-2xl font-semibold mb-2">{section.title}</h2>
                            {section.description && (
                                <p className="text-muted-foreground mb-6">
                                    {section.description}
                                </p>
                            )}
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {section.photos.map((photo) => (
                                    <div
                                        key={photo.id}
                                        className="relative aspect-square rounded-xl overflow-hidden group"
                                    >
                                        <Image
                                            src={photo.url}
                                            alt={photo.altText || section.title}
                                            fill
                                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                                            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                                        />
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
