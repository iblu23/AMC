import Link from 'next/link';
import { LOCAL_SEO_PLUM_MUTED, LOCAL_SEO_PLUM_SOFT } from '@/components/local-seo-landing/glassTokens';

export interface LocalSeoBreadcrumbItem {
    label: string;
    href?: string;
}

interface LocalSeoBreadcrumbsProps {
    items: LocalSeoBreadcrumbItem[];
    className?: string;
}

export function LocalSeoBreadcrumbs({ items, className = '' }: LocalSeoBreadcrumbsProps) {
    if (items.length === 0) {
        return null;
    }

    return (
        <nav className={`mb-6 ${className}`} aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;
                    return (
                        <li key={`${item.label}-${index}`} className="flex items-center gap-2">
                            {index > 0 ? (
                                <span aria-hidden style={{ color: LOCAL_SEO_PLUM_SOFT }}>
                                    /
                                </span>
                            ) : null}
                            {isLast || !item.href ? (
                                <span
                                    className="font-medium"
                                    style={{ color: LOCAL_SEO_PLUM_MUTED }}
                                    aria-current={isLast ? 'page' : undefined}
                                >
                                    {item.label}
                                </span>
                            ) : (
                                <Link
                                    href={item.href}
                                    className="hover:opacity-80 transition-opacity duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.45)] focus-visible:ring-offset-2 rounded-sm"
                                    style={{ color: LOCAL_SEO_PLUM_SOFT }}
                                >
                                    {item.label}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
