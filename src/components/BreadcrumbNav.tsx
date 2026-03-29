/**
 * BreadcrumbNav Component
 *
 * Auto-generated breadcrumb navigation with:
 * - Visual breadcrumb trail (accessible nav > ol structure)
 * - JSON-LD BreadcrumbList schema injection
 * - Automatic route-to-label mapping with i18n support
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Home } from 'lucide-react';
import { SEO_CONFIG, ROUTE_LABELS, DEFAULT_LANGUAGE } from '@/lib/seoConfig';
import { buildBreadcrumbSchema } from '@/lib/medicalSchema';
import { StructuredData } from './StructuredData';

interface BreadcrumbNavProps {
    /** Override items instead of auto-generating from route */
    items?: { label: string; path: string }[];
    /** Additional CSS classes */
    className?: string;
    /** Whether to show the visual breadcrumb (JSON-LD always renders) */
    showVisual?: boolean;
}

export const BreadcrumbNav = ({
    items: customItems,
    className = '',
    showVisual = true,
}: BreadcrumbNavProps) => {
    const pathname = usePathname();
    const { i18n, t } = useTranslation();
    const lang = i18n.language || DEFAULT_LANGUAGE;
    const labels = ROUTE_LABELS[lang] || ROUTE_LABELS[DEFAULT_LANGUAGE];

    // Build breadcrumb items from the current route
    const breadcrumbItems = customItems
        ? customItems.map((item) => ({ label: item.label, path: item.path }))
        : buildBreadcrumbsFromPath(pathname ?? '/', labels);

    // Build JSON-LD data
    const schemaItems = breadcrumbItems.map((item) => ({
        name: item.label,
        url: `${SEO_CONFIG.siteUrl}${item.path}`,
    }));

    // Don't render on homepage
    if (pathname === '/' && !customItems) return null;

    return (
        <>
            {/* JSON-LD Schema */}
            <StructuredData data={buildBreadcrumbSchema(schemaItems)} testId="breadcrumb" />

            {/* Visual Breadcrumb */}
            {showVisual && (
                <nav
                    aria-label={t('a11y.breadcrumb', 'Nawigacja okruszkowa')}
                    className={`breadcrumb-nav ${className}`}
                >
                    <ol
                        className="flex items-center gap-1.5 text-sm text-muted-foreground"
                        itemScope
                        itemType="https://schema.org/BreadcrumbList"
                    >
                        {breadcrumbItems.map((item, index) => {
                            const isLast = index === breadcrumbItems.length - 1;
                            const isHome = index === 0;

                            return (
                                <li
                                    key={item.path}
                                    className="flex items-center gap-1.5"
                                    itemProp="itemListElement"
                                    itemScope
                                    itemType="https://schema.org/ListItem"
                                >
                                    {index > 0 && (
                                        <ChevronRight
                                            className="h-3.5 w-3.5 text-muted-foreground/50 flex-shrink-0"
                                            aria-hidden="true"
                                        />
                                    )}

                                    {isLast ? (
                                        <span
                                            className="text-foreground font-medium truncate max-w-[200px]"
                                            itemProp="name"
                                            aria-current="page"
                                        >
                                            {item.label}
                                        </span>
                                    ) : (
                                        <Link
                                            href={item.path}
                                            className="hover:text-primary transition-colors truncate max-w-[200px] inline-flex items-center gap-1"
                                            itemProp="item"
                                            prefetch={false}
                                        >
                                            {isHome && (
                                                <Home className="h-3.5 w-3.5 flex-shrink-0" />
                                            )}
                                            <span itemProp="name">{item.label}</span>
                                        </Link>
                                    )}

                                    <meta itemProp="position" content={String(index + 1)} />
                                </li>
                            );
                        })}
                    </ol>
                </nav>
            )}
        </>
    );
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildBreadcrumbsFromPath(
    pathname: string,
    labels: Record<string, string>
): { label: string; path: string }[] {
    const crumbs: { label: string; path: string }[] = [
        { label: labels['/'] || 'Start', path: '/' },
    ];

    if (pathname === '/') return crumbs;

    const segments = pathname.split('/').filter(Boolean);
    let currentPath = '';

    for (const segment of segments) {
        currentPath += `/${segment}`;
        const label = labels[currentPath] || formatSegment(segment);
        crumbs.push({ label, path: currentPath });
    }

    return crumbs;
}

function formatSegment(segment: string): string {
    return segment.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export default BreadcrumbNav;
