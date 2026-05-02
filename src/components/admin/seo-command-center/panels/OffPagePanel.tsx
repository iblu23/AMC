import { ExternalLink, Link2, MessageSquare, Share2 } from 'lucide-react';

import type { PanelProps } from './types';

export default function OffPagePanel(_props: PanelProps) {
    return (
        <div className="space-y-4">
            <p className="text-sm text-[#5A6A7E]">
                Off-page signals are managed outside the website (backlinks, brand mentions,
                social signals). The platform records nothing automatically here — use the
                external tools below and keep the team&apos;s audit log in Notion.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <ToolCard
                    icon={Link2}
                    title="Backlinks"
                    items={[
                        {
                            label: 'Search Console – Links report',
                            href: 'https://search.google.com/search-console/links',
                        },
                        { label: 'Ahrefs site explorer', href: 'https://ahrefs.com/site-explorer' },
                        { label: 'Semrush backlink analytics', href: 'https://www.semrush.com/analytics/backlinks/' },
                    ]}
                />
                <ToolCard
                    icon={MessageSquare}
                    title="Brand mentions"
                    items={[
                        { label: 'Google Alerts', href: 'https://www.google.com/alerts' },
                        { label: 'Brand24', href: 'https://brand24.com/' },
                        { label: 'Mention.com', href: 'https://mention.com/' },
                    ]}
                />
                <ToolCard
                    icon={Share2}
                    title="Social signals"
                    items={[
                        { label: 'Meta Business Suite', href: 'https://business.facebook.com/' },
                        { label: 'Instagram Insights', href: 'https://business.instagram.com/' },
                        { label: 'LinkedIn analytics', href: 'https://www.linkedin.com/' },
                    ]}
                />
            </div>
            <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#1D1F26] mb-2">Recommended cadence</h3>
                <ul className="text-sm text-[#5A6A7E] list-disc ml-5 space-y-1">
                    <li>Weekly: scan new backlinks, disavow obvious spam.</li>
                    <li>Monthly: audit brand mentions, reply to high-trust ones.</li>
                    <li>Quarterly: prune toxic links, file press/PR outreach plan.</li>
                </ul>
            </div>
        </div>
    );
}

function ToolCard({
    icon: Icon,
    title,
    items,
}: {
    icon: typeof Link2;
    title: string;
    items: { label: string; href: string }[];
}) {
    return (
        <div className="rounded-lg border border-[#E2E6EA] bg-white p-4">
            <div className="flex items-center gap-2 text-[#1D5394] mb-2">
                <Icon className="w-4 h-4" aria-hidden />
                <span className="text-sm font-semibold">{title}</span>
            </div>
            <ul className="space-y-1 text-sm">
                {items.map((it) => (
                    <li key={it.href}>
                        <a
                            className="inline-flex items-center gap-1 text-[#1D5394] hover:underline"
                            href={it.href}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {it.label} <ExternalLink className="w-3 h-3" aria-hidden />
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
