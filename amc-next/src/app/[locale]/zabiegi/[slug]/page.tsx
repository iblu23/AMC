import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Clock, Banknote } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { buildPageMetadata } from '@/lib/seo';
import { BreadcrumbJsonLd, MedicalProcedureJsonLd } from '@/components/SeoSchemas';

export const revalidate = 1800;

interface Props {
    params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale, slug } = await params;

    let procedure: { name: string; description: string | null; category: string | null } | null = null;
    try {
        procedure = await prisma.procedure.findUnique({
            where: { slug },
            select: { name: true, description: true, category: true },
        });
    } catch { /* DB unavailable */ }

    if (!procedure) {
        return { title: 'Not Found' };
    }

    const plainDesc = procedure.description
        ? procedure.description.replace(/<[^>]*>/g, '').slice(0, 160)
        : procedure.name;

    return buildPageMetadata({
        locale,
        path: `/zabiegi/${slug}`,
        title: procedure.name,
        description: plainDesc,
        keywords: [procedure.name, procedure.category || '', locale === 'de' ? 'Stettin' : 'Szczecin', 'Art Medical Center'].filter(Boolean).join(', '),
    });
}

export default async function ProcedureDetailPage({ params }: Props) {
    const { locale, slug } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    let procedure: {
        id: number;
        name: string;
        slug: string;
        category: string | null;
        subcategory: string | null;
        description: string | null;
        requirements: string | null;
        price: number;
        priceText: string | null;
        durationMinutes: number | null;
        imageUrl: string | null;
        steps: {
            id: number;
            title: string | null;
            instructions: string | null;
            orderIndex: number;
            image: { url: string; altText: string | null } | null;
        }[];
    } | null = null;

    try {
        procedure = await prisma.procedure.findUnique({
            where: { slug },
            include: {
                steps: {
                    orderBy: { orderIndex: 'asc' },
                    include: { image: { select: { url: true, altText: true } } },
                },
            },
        });
    } catch { /* DB unavailable */ }

    if (!procedure) {
        notFound();
    }

    const breadcrumbs = [
        { name: t('nav.home'), url: `/${locale}` },
        { name: t('nav.procedures'), url: `/${locale}/zabiegi` },
        { name: procedure.name, url: `/${locale}/zabiegi/${slug}` },
    ];

    return (
        <div className="py-32 relative z-10">
            <BreadcrumbJsonLd items={breadcrumbs} />
            <MedicalProcedureJsonLd
                name={procedure.name}
                description={procedure.description}
                category={procedure.category}
                price={procedure.price}
                currency="PLN"
                durationMinutes={procedure.durationMinutes}
                imageUrl={procedure.imageUrl}
            />

            <div className="container mx-auto px-4 max-w-4xl">
                {/* Visible breadcrumb nav */}
                <nav aria-label="Breadcrumb" className="mb-8">
                    <ol className="flex items-center gap-2 text-sm text-muted-foreground">
                        {breadcrumbs.map((crumb, i) => (
                            <li key={crumb.url} className="flex items-center gap-2">
                                {i > 0 && <span>/</span>}
                                {i < breadcrumbs.length - 1 ? (
                                    <Link href={crumb.url} className="hover:text-primary transition-colors">
                                        {crumb.name}
                                    </Link>
                                ) : (
                                    <span className="text-foreground font-medium">{crumb.name}</span>
                                )}
                            </li>
                        ))}
                    </ol>
                </nav>

                <Link
                    href={`/${locale}/zabiegi`}
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('nav.procedures')}
                </Link>

                {procedure.imageUrl && (
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-8">
                        <Image
                            src={procedure.imageUrl}
                            alt={procedure.name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 800px"
                            priority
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
                    {procedure.durationMinutes && (
                        <span className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            {procedure.durationMinutes} min
                        </span>
                    )}
                    <span className="flex items-center gap-2">
                        <Banknote className="w-4 h-4" />
                        {procedure.priceText || `${procedure.price} PLN`}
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

                {procedure.steps.length > 0 && (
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
                                        {step.image && (
                                            <div className="mt-4 relative w-full aspect-video rounded-xl overflow-hidden">
                                                <Image
                                                    src={step.image.url}
                                                    alt={step.image.altText || step.title || ''}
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
