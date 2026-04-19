import Link from 'next/link';
import { query } from '@/db/drizzle';
import { toLocalePrefixedPath } from '@/lib/localePublicPaths';

type Locale = 'pl' | 'en' | 'de';

type PanelVariant = 'homepage' | 'hub';

type ProcedureRow = {
    slug: string;
    name: string;
};

type NewsRow = {
    slug: string;
    title: string;
};

type PatientRow = {
    slug: string;
    title: string;
};

type StaffRow = {
    slug: string;
    name: string;
    specialization: string | null;
};

type LinkItem = {
    href: string;
    anchor: string;
};

async function loadLatestIndexableLinks(locale: Locale): Promise<LinkItem[]> {
    const [proceduresRes, newsRes, patientsRes, staffRes] = await Promise.all([
        query<ProcedureRow>(
            `SELECT slug, name
             FROM procedures
             WHERE is_active = 1
               AND COALESCE(is_archived, 0) = 0
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY updated_at DESC
             LIMIT 2`
        ),
        query<NewsRow>(
            `SELECT slug, title
             FROM news
             WHERE is_published = 1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY COALESCE(published_at, updated_at) DESC
             LIMIT 2`
        ),
        query<PatientRow>(
            `SELECT slug, title
             FROM patient_content
             WHERE is_published = 1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY updated_at DESC
             LIMIT 2`
        ),
        query<StaffRow>(
            `SELECT slug, name, specialization
             FROM staff
             WHERE is_active = 1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY updated_at DESC
             LIMIT 2`
        ),
    ]);

    const links: LinkItem[] = [];

    for (const row of proceduresRes.rows) {
        links.push({
            href: toLocalePrefixedPath(`/procedures/${row.slug}`, locale),
            anchor: `Explore ${row.name} procedure details and consultation pathway`,
        });
    }

    for (const row of newsRes.rows) {
        links.push({
            href: toLocalePrefixedPath(`/news/${row.slug}`, locale),
            anchor: `Read expert update: ${row.title}`,
        });
    }

    for (const row of patientsRes.rows) {
        links.push({
            href: toLocalePrefixedPath(`/patients/${row.slug}`, locale),
            anchor: `Review patient guide: ${row.title}`,
        });
    }

    for (const row of staffRes.rows) {
        const specializationSuffix = row.specialization ? ` in ${row.specialization}` : '';
        links.push({
            href: toLocalePrefixedPath(`/team/${row.slug}`, locale),
            anchor: `Meet ${row.name}${specializationSuffix} and clinical profile`,
        });
    }

    return links.slice(0, 8);
}

function buildHubLinks(locale: Locale): LinkItem[] {
    return [
        {
            href: toLocalePrefixedPath('/procedures', locale),
            anchor: 'Browse all plastic surgery and aesthetic procedures',
        },
        {
            href: toLocalePrefixedPath('/news', locale),
            anchor: 'Read plastic surgery insights and recovery guidance',
        },
        {
            href: toLocalePrefixedPath('/patients', locale),
            anchor: 'Access patient preparation and aftercare resources',
        },
        {
            href: toLocalePrefixedPath('/team', locale),
            anchor: 'View board-certified surgeon and specialist profiles',
        },
    ];
}

export default async function InternalLinkHierarchyPanel({
    locale,
    variant,
}: {
    locale: Locale;
    variant?: PanelVariant;
}) {
    const panelVariant = variant || 'hub';
    const [latestLinks, hubLinks] = await Promise.all([
        loadLatestIndexableLinks(locale),
        Promise.resolve(buildHubLinks(locale)),
    ]);

    if (latestLinks.length === 0 && hubLinks.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Internal linking hub"
            className={
                panelVariant === 'homepage'
                    ? 'relative z-20 mx-auto mt-8 w-full max-w-[1320px] px-4 sm:px-6 md:px-8'
                    : 'relative z-20 mx-auto mb-8 mt-2 w-full max-w-[1320px] px-4 sm:px-6 md:px-8'
            }
        >
            <div className="rounded-[2rem] border border-[rgba(206,163,120,0.28)] bg-[linear-gradient(145deg,rgba(255,253,250,0.84)_0%,rgba(250,245,238,0.78)_100%)] px-6 py-6 shadow-[0_16px_44px_rgba(46,25,43,0.11)] backdrop-blur-[10px]">
                <p
                    className="text-xs uppercase tracking-[0.18em]"
                    style={{ color: 'rgba(46,25,43,0.62)' }}
                >
                    Strategic Discovery Links
                </p>
                <h2
                    className="mt-2 text-lg font-semibold"
                    style={{ color: 'var(--dark-plum, #2e192b)' }}
                >
                    Faster crawl paths to priority treatment content
                </h2>

                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                    <div>
                        <h3
                            className="text-sm font-medium"
                            style={{ color: 'var(--brand-plum-deep, #775262)' }}
                        >
                            New and updated index-priority pages
                        </h3>
                        <ul className="mt-3 space-y-2">
                            {latestLinks.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        className="text-sm leading-relaxed text-[var(--dark-plum,#2e192b)] underline decoration-[rgba(119,82,98,0.35)] underline-offset-4 transition-colors duration-200 ease-in-out hover:text-[var(--brand-plum-deep,#775262)]"
                                    >
                                        {item.anchor}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3
                            className="text-sm font-medium"
                            style={{ color: 'var(--brand-plum-deep, #775262)' }}
                        >
                            Core hub routes with high internal authority
                        </h3>
                        <ul className="mt-3 space-y-2">
                            {hubLinks.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        className="text-sm leading-relaxed text-[var(--dark-plum,#2e192b)] underline decoration-[rgba(119,82,98,0.35)] underline-offset-4 transition-colors duration-200 ease-in-out hover:text-[var(--brand-plum-deep,#775262)]"
                                    >
                                        {item.anchor}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}
