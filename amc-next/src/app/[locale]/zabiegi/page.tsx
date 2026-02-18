'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import Image from 'next/image';

interface Procedure {
    id: number;
    name: string;
    slug: string;
    category: string | null;
    description: string | null;
    price: number;
    price_text: string | null;
    duration_minutes: number;
    image_url: string | null;
    is_featured: number;
}

export default function ProceduresPage() {
    const t = useTranslations();
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    useEffect(() => {
        fetch('/api/procedures')
            .then((res) => res.json())
            .then((data) => {
                if (data.success) setProcedures(data.data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const categories = [...new Set(procedures.map((p) => p.category).filter(Boolean))] as string[];
    const filtered = selectedCategory
        ? procedures.filter((p) => p.category === selectedCategory)
        : procedures;

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.procedures')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.procedures')}</h1>
                </div>

                {/* Category Filter */}
                {categories.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-3 mb-12">
                        <button
                            onClick={() => setSelectedCategory(null)}
                            className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                                !selectedCategory
                                    ? 'bg-primary text-primary-foreground shadow-primary'
                                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                            }`}
                        >
                            Wszystkie
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                                    selectedCategory === cat
                                        ? 'bg-primary text-primary-foreground shadow-primary'
                                        : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="animate-pulse rounded-2xl bg-muted/30 h-72" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {filtered.map((proc) => (
                            <div
                                key={proc.id}
                                className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30"
                            >
                                {proc.image_url && (
                                    <div className="relative h-48 w-full">
                                        <Image
                                            src={proc.image_url}
                                            alt={proc.name}
                                            fill
                                            className="object-cover"
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        />
                                    </div>
                                )}
                                <div className="p-6">
                                    <h3 className="text-lg font-semibold mb-2">{proc.name}</h3>
                                    {proc.category && (
                                        <span className="inline-block px-3 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full mb-3">
                                            {proc.category}
                                        </span>
                                    )}
                                    {proc.description && (
                                        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                                            {proc.description}
                                        </p>
                                    )}
                                    <div className="flex items-center justify-between">
                                        <span className="text-lg font-bold text-primary">
                                            {proc.price_text ||
                                                `${proc.price.toLocaleString('pl-PL')} PLN`}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {proc.duration_minutes} min
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}
