'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

interface Section {
    id: number;
    sectionKey: string;
    title: string;
    description: string | null;
    photos: { id: number; url: string; altText: string | null }[];
}

export default function GalleryManager({ token }: { token: string }) {
    const [sections, setSections] = useState<Section[]>([]);
    const [loading, setLoading] = useState(true);
    const headers = { Authorization: `Bearer ${token}` };

    useEffect(() => {
        fetch('/api/gallery-sections', { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setSections(d.data);
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <div>
            <h2 className="text-2xl font-bold mb-6">Zarządzanie Galerią</h2>
            {loading ? (
                <div className="space-y-4">
                    {[1, 2].map((i) => (
                        <div key={i} className="animate-pulse h-40 rounded-2xl bg-muted/30" />
                    ))}
                </div>
            ) : (
                <div className="space-y-8">
                    {sections.map((section) => (
                        <div
                            key={section.id}
                            className="bg-white/60 dark:bg-white/5 rounded-2xl border border-border/20 p-6"
                        >
                            <h3 className="text-lg font-semibold mb-2">{section.title}</h3>
                            {section.description && (
                                <p className="text-sm text-muted-foreground mb-4">
                                    {section.description}
                                </p>
                            )}
                            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                                {section.photos.map((photo) => (
                                    <div
                                        key={photo.id}
                                        className="relative aspect-square rounded-xl overflow-hidden group"
                                    >
                                        <Image
                                            src={photo.url}
                                            alt={photo.altText || section.title}
                                            fill
                                            className="object-cover"
                                            sizes="150px"
                                        />
                                    </div>
                                ))}
                                {section.photos.length === 0 && (
                                    <p className="col-span-full text-sm text-muted-foreground">
                                        Brak zdjęć
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
