'use client';

import { startTransition, useState } from 'react';
import Image from 'next/image';

interface ProcedureItem {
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
}

export function ProcedureCategoryFilter({
    procedures,
    categories,
}: {
    procedures: ProcedureItem[];
    categories: string[];
}) {
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    const handleSelect = (cat: string | null) => {
        startTransition(() => setSelectedCategory(cat));
    };

    const filtered = selectedCategory
        ? procedures.filter((p) => p.category === selectedCategory)
        : procedures;

    return (
        <>
            {categories.length > 0 && (
                <div className="flex flex-wrap justify-center gap-3 mb-12">
                    <button
                        onClick={() => handleSelect(null)}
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
                            onClick={() => handleSelect(cat)}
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filtered.map((proc) => (
                    <div
                        key={proc.id}
                        className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30"
                    >
                        {proc.imageUrl && (
                            <div className="relative h-48 w-full">
                                <Image
                                    src={proc.imageUrl}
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
                                    {proc.priceText ||
                                        `${proc.price.toLocaleString('pl-PL')} PLN`}
                                </span>
                                {proc.durationMinutes && (
                                    <span className="text-sm text-muted-foreground">
                                        {proc.durationMinutes} min
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}
