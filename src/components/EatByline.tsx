import type { CitationEntry, EatFields } from '@/lib/eatFields';

interface EatBylineProps {
    eat: EatFields;
    locale?: string;
    className?: string;
}

function formatDate(isoStr: string, locale: string): string {
    try {
        return new Date(isoStr).toLocaleDateString(locale, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    } catch {
        return isoStr.slice(0, 10);
    }
}

function CitationList({ citations }: { citations: CitationEntry[] }) {
    if (citations.length === 0) return null;
    return (
        <details className="mt-3">
            <summary className="cursor-pointer select-none text-xs font-medium uppercase tracking-wide text-foreground/50 hover:text-foreground/70">
                Źródła ({citations.length})
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-foreground/60">
                {citations.map((c, i) => (
                    <li key={i}>
                        {c.url ? (
                            <a
                                href={c.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline underline-offset-2 hover:text-foreground/90"
                            >
                                {c.title}
                            </a>
                        ) : (
                            c.title
                        )}
                        {c.authors ? ` — ${c.authors}` : ''}
                        {c.journal ? `. ${c.journal}` : ''}
                        {c.year ? `, ${c.year}` : ''}
                        {c.pmid ? (
                            <span className="ml-1 opacity-60">
                                {' '}[PMID:{' '}
                                <a
                                    href={`https://pubmed.ncbi.nlm.nih.gov/${c.pmid}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline"
                                >
                                    {c.pmid}
                                </a>
                                ]
                            </span>
                        ) : null}
                    </li>
                ))}
            </ol>
        </details>
    );
}

/**
 * Server-rendered E-E-A-T byline: reviewer name + review/update dates + citations.
 * Returns null when no E-E-A-T data is populated so pages with no data are unaffected.
 */
export default function EatByline({ eat, locale = 'pl-PL', className = '' }: EatBylineProps) {
    const { reviewedBy, reviewedAt, lastUpdatedAt, citations } = eat;
    const hasContent = reviewedBy || reviewedAt || lastUpdatedAt || citations.length > 0;
    if (!hasContent) return null;

    return (
        <aside
            className={`my-6 rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-sm backdrop-blur-sm ${className}`}
            aria-label="Weryfikacja medyczna"
        >
            {reviewedBy ? (
                <p className="font-medium text-foreground/90">
                    <span className="mr-1 text-foreground/50">Zweryfikowane medycznie przez</span>
                    <strong className="text-foreground">{reviewedBy.name}</strong>
                    {reviewedBy.title ? (
                        <span className="text-foreground/70">, {reviewedBy.title}</span>
                    ) : null}
                </p>
            ) : null}

            {reviewedAt || lastUpdatedAt ? (
                <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-foreground/55">
                    {reviewedAt ? (
                        <span>
                            Ostatnia recenzja:{' '}
                            <time dateTime={reviewedAt.slice(0, 10)}>
                                {formatDate(reviewedAt, locale)}
                            </time>
                        </span>
                    ) : null}
                    {lastUpdatedAt ? (
                        <span>
                            Ostatnia aktualizacja:{' '}
                            <time dateTime={lastUpdatedAt.slice(0, 10)}>
                                {formatDate(lastUpdatedAt, locale)}
                            </time>
                        </span>
                    ) : null}
                </p>
            ) : null}

            <CitationList citations={citations} />
        </aside>
    );
}
