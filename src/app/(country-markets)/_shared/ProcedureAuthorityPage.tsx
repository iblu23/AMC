import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StructuredData } from '@/components/StructuredData';
import { buildFAQSchema } from '@/lib/medicalSchema';
import {
    COMPARISON_PAGES,
    COUNTRY_HUBS,
    PROCEDURE_AUTHORITY_PAGES,
    type ProcedureSlug,
} from '@/lib/geoAuthority';

interface ProcedureAuthorityPageProps {
    slug: ProcedureSlug;
}

export function ProcedureAuthorityPage({ slug }: ProcedureAuthorityPageProps) {
    const page = PROCEDURE_AUTHORITY_PAGES[slug];
    if (!page) {
        notFound();
    }

    const faq = [
        {
            question: `Who is a good candidate for ${page.name.toLowerCase()}?`,
            answer: 'Candidates are assessed individually through consultation, medical history review, and realistic outcome planning.',
        },
        {
            question: `Can international patients plan ${page.name.toLowerCase()} safely?`,
            answer: 'Yes, with staged planning, documented recovery milestones, and safe travel timing after surgeon clearance.',
        },
    ];

    return (
        <main className="mx-auto w-full max-w-5xl px-6 py-16 text-foreground">
            <StructuredData
                testId={`${page.slug}-procedure-schema`}
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'MedicalProcedure',
                    '@id': `https://artmedicalcenter.com/${page.slug}#medical-procedure`,
                    name: page.name,
                    description: page.summary,
                    url: `https://artmedicalcenter.com/${page.slug}`,
                    procedureType: 'https://schema.org/SurgicalProcedure',
                    availableService: page.linkedHubs.map((hubSlug) => ({
                        '@type': 'MedicalWebPage',
                        url: `https://artmedicalcenter.com/${hubSlug}`,
                    })),
                }}
            />
            <StructuredData data={buildFAQSchema(faq)} testId={`${page.slug}-faq`} />

            <h1 className="text-4xl font-semibold tracking-tight">{page.name}</h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">{page.summary}</p>

            <section className="mt-10 rounded-2xl border border-border/50 bg-background/60 p-6">
                <h2 className="text-2xl font-semibold">What to compare before booking</h2>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    <li>
                        Surgeon qualification, case complexity, and realistic treatment candidacy.
                    </li>
                    <li>Pre-op preparation requirements and post-op monitoring intensity.</li>
                    <li>
                        Total pathway value, including travel, accommodation, and recovery support.
                    </li>
                </ul>
            </section>

            {page.decisionChecklist?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Decision checklist</h2>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {page.decisionChecklist.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                </section>
            ) : null}

            {page.recoveryMilestones?.length ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Recovery milestones</h2>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        {page.recoveryMilestones.map((milestone) => (
                            <li key={milestone}>{milestone}</li>
                        ))}
                    </ul>
                </section>
            ) : null}

            {page.primaryComparisonSlug ? (
                <section className="mt-8 rounded-2xl border border-border/50 bg-background/60 p-6">
                    <h2 className="text-2xl font-semibold">Cost comparison next step</h2>
                    <p className="mt-3 text-sm text-muted-foreground">
                        Review the dedicated comparison before booking to validate full pathway
                        economics and travel-safe planning.
                    </p>
                    <div className="mt-4">
                        <Link
                            href={`/${page.primaryComparisonSlug}`}
                            className="rounded-full border border-border/40 px-4 py-2 text-sm"
                        >
                            {COMPARISON_PAGES[page.primaryComparisonSlug].title}
                        </Link>
                    </div>
                </section>
            ) : null}

            <nav className="mt-8 flex flex-wrap gap-3 text-sm" aria-label="Procedure cluster links">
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
