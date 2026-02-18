'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import Image from 'next/image';

interface GallerySection {
    section_key: string;
    title: string;
    description: string | null;
    photos: {
        id: number;
        url: string;
        alt_text: string | null;
        width: number | null;
        height: number | null;
    }[];
}

export default function GalleryPage() {
    const t = useTranslations();
    const [sections, setSections] = useState<GallerySection[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/gallery-sections')
            .then((res) => res.json())
            .then((data) => {
                if (data.success) setSections(data.data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.gallery')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.gallery')}</h1>
                </div>

                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                            <div
                                key={i}
                                className="animate-pulse rounded-xl bg-muted/30 aspect-square"
                            />
                        ))}
                    </div>
                ) : (
                    <div className="space-y-16">
                        {sections.map((section) => (
                            <div key={section.section_key}>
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
                                                alt={photo.alt_text || section.title}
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
                )}
            </div>
        </main>
    );
}
