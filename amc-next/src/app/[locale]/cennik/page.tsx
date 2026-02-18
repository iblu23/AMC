'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

interface Procedure {
    id: number;
    name: string;
    category: string | null;
    price: number;
    price_text: string | null;
    duration_minutes: number;
}

export default function PriceListPage() {
    const t = useTranslations();
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/procedures')
            .then((res) => res.json())
            .then((data) => {
                if (data.success) setProcedures(data.data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const grouped = procedures.reduce(
        (acc, proc) => {
            const cat = proc.category || 'Inne';
            if (!acc[cat]) acc[cat] = [];
            acc[cat].push(proc);
            return acc;
        },
        {} as Record<string, Procedure[]>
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

                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="animate-pulse rounded-xl bg-muted/30 h-16" />
                        ))}
                    </div>
                ) : (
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
                                                <p className="text-sm text-muted-foreground">
                                                    {proc.duration_minutes} min
                                                </p>
                                            </div>
                                            <span className="text-lg font-bold text-primary whitespace-nowrap ml-4">
                                                {proc.price_text ||
                                                    `${proc.price.toLocaleString('pl-PL')} PLN`}
                                            </span>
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
