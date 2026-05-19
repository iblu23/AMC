/**
 * Internal Linking Engine Component
 *
 * AMC 21-System Mesh: System 15 - Internal Linking Graph Optimizer
 *
 * Generates contextual internal links for content-location pages to improve
 * crawlability and reduce "Discovered - not indexed" issues.
 */

import Link from 'next/link';
import { ArrowRight, MapPin, User, FileText, HelpCircle } from 'lucide-react';

interface RelatedLink {
    type: 'procedure' | 'staff' | 'location' | 'faq' | 'news';
    title: string;
    url: string;
    description?: string;
}

interface InternalLinkingEngineProps {
    currentProcedureSlug: string;
    currentLocationSlug: string;
    locale: string;
    relatedProcedures?: Array<{ slug: string; name: string; category?: string }>;
    relatedStaff?: Array<{ slug: string; name: string; title?: string; specialization?: string }>;
    faqs?: Array<{ question: string; answer: string }>;
    className?: string;
}

export function InternalLinkingEngine({
    currentProcedureSlug,
    currentLocationSlug,
    locale,
    relatedProcedures = [],
    relatedStaff = [],
    faqs = [],
    className = '',
}: InternalLinkingEngineProps) {
    // Generate internal link graph for this content-location page
    const links: RelatedLink[] = [];

    // Link to procedure base page (parent)
    links.push({
        type: 'procedure',
        title: 'General Information',
        url: `/${locale === 'pl' ? 'zabiegi' : 'procedures'}/${currentProcedureSlug}`,
        description: 'View general procedure details',
    });

    // Link to location page
    links.push({
        type: 'location',
        title: 'Location Information',
        url: `/${locale === 'pl' ? 'lokalizacje' : 'locations'}/${currentLocationSlug}`,
        description: 'Learn more about this location',
    });

    // Related procedures in same category
    relatedProcedures
        .filter(p => p.slug !== currentProcedureSlug)
        .slice(0, 3)
        .forEach(proc => {
            links.push({
                type: 'procedure',
                title: proc.name,
                url: `/${locale === 'pl' ? 'zabiegi' : 'procedures'}/${proc.slug}/${currentLocationSlug}`,
                description: proc.category,
            });
        });

    // Related staff (physicians)
    relatedStaff.slice(0, 3).forEach(staff => {
        links.push({
            type: 'staff',
            title: staff.name,
            url: `/${locale === 'pl' ? 'zespol' : 'team'}/${staff.slug}`,
            description: staff.title || staff.specialization,
        });
    });

    // FAQ anchor links
    faqs.slice(0, 3).forEach((faq, idx) => {
        links.push({
            type: 'faq',
            title: faq.question,
            url: `#faq-${idx}`,
            description: 'Jump to FAQ',
        });
    });

    if (links.length === 0) return null;

    return (
        <nav
            className={`internal-linking-engine ${className}`}
            aria-label="Related pages"
        >
            <h3 className="text-sm font-semibold text-foreground/70 uppercase tracking-wider mb-3">
                Related Information
            </h3>
            <ul className="space-y-2">
                {links.map((link, idx) => (
                    <li key={`${link.type}-${idx}`}>
                        <Link
                            href={link.url}
                            className="group flex items-start gap-2 p-2 rounded-md hover:bg-accent/50 transition-colors"
                        >
                            <span className="mt-0.5 text-foreground/50">
                                {link.type === 'procedure' && <FileText className="w-4 h-4" />}
                                {link.type === 'staff' && <User className="w-4 h-4" />}
                                {link.type === 'location' && <MapPin className="w-4 h-4" />}
                                {link.type === 'faq' && <HelpCircle className="w-4 h-4" />}
                            </span>
                            <div className="flex-1 min-w-0">
                                <span className="block text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                                    {link.title}
                                </span>
                                {link.description && (
                                    <span className="block text-xs text-foreground/50 truncate">
                                        {link.description}
                                    </span>
                                )}
                            </div>
                            <ArrowRight className="w-4 h-4 text-foreground/30 group-hover:text-foreground/60 transition-colors flex-shrink-0" />
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

/**
 * Breadcrumb structured data generator for content-location pages
 * Helps Google understand page hierarchy
 */
export function generateContentLocationBreadcrumb(
    procedureName: string,
    procedureSlug: string,
    locationName: string,
    locationSlug: string,
    locale: string
) {
    const basePath = locale === 'pl' ? 'zabiegi' : 'procedures';

    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: '/',
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: locale === 'pl' ? 'Zabiegi' : 'Procedures',
                item: `/${basePath}`,
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: procedureName,
                item: `/${basePath}/${procedureSlug}`,
            },
            {
                '@type': 'ListItem',
                position: 4,
                name: locationName,
                item: `/${basePath}/${procedureSlug}/${locationSlug}`,
            },
        ],
    };
}
