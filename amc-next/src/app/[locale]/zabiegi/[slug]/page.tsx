'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Clock, Banknote } from 'lucide-react';

interface ProcedureDetail {
    id: number;
    name: string;
    slug: string;
    category: string | null;
    subcategory: string | null;
    description: string | null;
    requirements: string | null;
    price: number;
    price_text: string | null;
    duration_minutes: number;
    image_url: string | null;
    steps?: {
        id: number;
        title: string | null;
        instructions: string | null;
        order_index: number;
        image_url: string | null;
        image_alt: string | null;
    }[];
}

export default function ProcedureDetailPage() {
    const params = useParams();
    const slug = params.slug as string;
    const locale = useLocale();
    const t = useTranslations();
    const [procedure, setProcedure] = useState<ProcedureDetail | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`/api/procedures/${slug}?lang=${locale}`)
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setProcedure(d.data);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [slug, locale]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground">Ładowanie...</div>
            </div>
        );
    }

    if (!procedure) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4">
                <h1 className="text-2xl font-semibold">{t('errors.notFound')}</h1>
                <Link
                    href={`/${locale}/zabiegi`}
                    className="text-primary hover:underline flex items-center gap-2"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('nav.procedures')}
                </Link>
            </div>
        );
    }

    return (
        <div className="py-32 relative z-10">
            <div className="container mx-auto px-4 max-w-4xl">
                <Link
                    href={`/${locale}/zabiegi`}
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('nav.procedures')}
                </Link>

                {procedure.image_url && (
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-8">
                        <Image
                            src={procedure.image_url}
                            alt={procedure.name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 800px"
                        />
                    </div>
                )}

                <div className="flex flex-wrap gap-3 mb-6">
                    {procedure.category && (
                        <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                            {procedure.category}
                        </span>
                    )}
                    {procedure.subcategory && (
                        <span className="px-3 py-1 bg-accent/10 text-accent rounded-full text-sm font-medium">
                            {procedure.subcategory}
                        </span>
                    )}
                </div>

                <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold mb-6">
                    {procedure.name}
                </h1>

                <div className="flex flex-wrap gap-6 mb-8 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {procedure.duration_minutes} min
                    </span>
                    <span className="flex items-center gap-2">
                        <Banknote className="w-4 h-4" />
                        {procedure.price_text || `${procedure.price} PLN`}
                    </span>
                </div>

                {procedure.description && (
                    <div
                        className="prose prose-lg max-w-none dark:prose-invert mb-12 prose-headings:text-foreground prose-p:text-foreground/80"
                        dangerouslySetInnerHTML={{ __html: procedure.description }}
                    />
                )}

                {procedure.requirements && (
                    <section className="mb-12">
                        <h2 className="text-2xl font-semibold mb-4">
                            {t('procedures.requirements')}
                        </h2>
                        <div
                            className="prose max-w-none dark:prose-invert prose-p:text-foreground/80"
                            dangerouslySetInnerHTML={{ __html: procedure.requirements }}
                        />
                    </section>
                )}

                {procedure.steps && procedure.steps.length > 0 && (
                    <section className="mb-12">
                        <h2 className="text-2xl font-semibold mb-6">{t('procedures.steps')}</h2>
                        <div className="space-y-6">
                            {procedure.steps.map((step, i) => (
                                <div
                                    key={step.id}
                                    className="flex gap-4 p-6 rounded-2xl bg-white/50 dark:bg-white/5 border border-border/20"
                                >
                                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                                        {i + 1}
                                    </div>
                                    <div className="flex-1">
                                        {step.title && (
                                            <h3 className="text-lg font-semibold mb-2">
                                                {step.title}
                                            </h3>
                                        )}
                                        {step.instructions && (
                                            <p className="text-muted-foreground">
                                                {step.instructions}
                                            </p>
                                        )}
                                        {step.image_url && (
                                            <div className="mt-4 relative w-full aspect-video rounded-xl overflow-hidden">
                                                <Image
                                                    src={step.image_url}
                                                    alt={step.image_alt || step.title || ''}
                                                    fill
                                                    className="object-cover"
                                                    sizes="(max-width: 768px) 100vw, 600px"
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <div className="text-center mt-12">
                    <Link
                        href={`/${locale}/konsultacja`}
                        className="inline-flex items-center justify-center px-8 py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
                    >
                        {t('buttons.bookConsultation')}
                    </Link>
                </div>
            </div>
        </div>
    );
}
