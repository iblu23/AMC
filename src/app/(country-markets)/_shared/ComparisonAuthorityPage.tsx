import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StructuredData } from '@/components/StructuredData';
import { buildFAQSchema } from '@/lib/medicalSchema';
import { COMPARISON_PAGES, COUNTRY_HUBS, type ComparisonSlug } from '@/lib/geoAuthority';

interface ComparisonAuthorityPageProps {
    slug: ComparisonSlug;
}

export function ComparisonAuthorityPage({ slug }: ComparisonAuthorityPageProps) {
    const page = COMPARISON_PAGES[slug];
    if (!page) {
        notFound();
    }

    const faq = [
        {
            question: 'How should patients compare cross-border surgery costs?',
            answer: 'Compare complete pathway costs, not only headline prices: consultation, procedure, anesthesia, recovery, and travel support.',
        },
        {
            question: 'Why are comparison pages important before booking?',
            answer: 'They help align budget, timeline, and safety expectations before committing to surgery abroad.',
        },
    ];

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData
                testId={`${page.slug}-comparison-schema`}
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalWebPage',
                    '@id': `https://artmedicalcenter.com/${page.slug}#comparison`,
                    name: page.title,
                    description: page.summary,
                    url: `https://artmedicalcenter.com/${page.slug}`,
                    about: page.linkedHubs.map((hubSlug) => ({
                        '@type': 'Country',
                        name: COUNTRY_HUBS[hubSlug].countryName,
                    })),
                }}
            />
            <StructuredData data={buildFAQSchema(faq)} testId={`${page.slug}-faq`} />

            <h1 className="text-4xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">{page.summary}</p>

            <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">How to use this comparison</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    <li>Evaluate full treatment economics, not just quoted surgery prices.</li>
                    <li>Assess travel burden, recovery duration, and return-to-work planning.</li>
                    <li>
                        Prioritize surgeon credentials, informed consent clarity, and follow-up
                        structure.
                    </li>
                </ul>
            </section>

            {page.keyFactors?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">
                        Key factors for decision-stage patients
                    </h2>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {page.keyFactors.map((factor) => (
                            <li key={factor}>{factor}</li>
                        ))}
                    </ul>
                </section>
            ) : null}

            {page.actionPlan?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Action plan before booking</h2>
                    <ol className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {page.actionPlan.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                </section>
            ) : null}

            <nav
                className="mt-8 flex flex-wrap gap-3 text-sm"
                aria-label="Comparison cluster links"
            >
                {page.linkedHubs.map((hubSlug) => {
                    const hub = COUNTRY_HUBS[hubSlug];
                    return (
                        <Link
                            key={hubSlug}
                            href={`/${hubSlug}`}
                            className="rounded-full border border-border/40 px-4 py-2"
                        >
                            {hub.countryName} hub
                        </Link>
                    );
                })}
                <Link href="/rezerwacja" className="rounded-full border border-border/40 px-4 py-2">
                    Booking page
                </Link>
            </nav>
        </main>
    );
}
