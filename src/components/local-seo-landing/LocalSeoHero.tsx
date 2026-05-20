'use client';

import type { ReactNode } from 'react';
import SectionIntroPanel from '@/components/SectionIntroPanel';
import { LocalSeoBreadcrumbs, type LocalSeoBreadcrumbItem } from '@/components/local-seo-landing/LocalSeoBreadcrumbs';
import { LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';

interface LocalSeoHeroProps {
    title: ReactNode;
    subtitle?: ReactNode;
    highlight?: ReactNode;
    breadcrumbs?: LocalSeoBreadcrumbItem[];
    /** Distance badge text, e.g. "42 km od kliniki" */
    distanceBadge?: string;
    className?: string;
}

export function LocalSeoHero({
    title,
    subtitle,
    highlight,
    breadcrumbs = [],
    distanceBadge,
    className = '',
}: LocalSeoHeroProps) {
    return (
        <header className={`max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 lg:mb-16 ${className}`}>
            {typeof title === 'string' ? (
                <h1 className="sr-only speakable">{title}</h1>
            ) : null}
            {breadcrumbs.length > 0 ? <LocalSeoBreadcrumbs items={breadcrumbs} /> : null}
            <SectionIntroPanel
                title={title}
                subtitle={subtitle}
                highlight={highlight}
                compact
                showLogo
                className="speakable"
            />
            {distanceBadge ? (
                <p
                    className="mt-6 text-center text-sm font-medium tracking-wide speakable"
                    style={{ color: LOCAL_SEO_PLUM_MUTED }}
                >
                    <span
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
                        style={{
                            background: 'rgba(255, 253, 250, 0.55)',
                            backdropFilter: 'blur(12px)',
                            WebkitBackdropFilter: 'blur(12px)',
                            border: '1px solid rgba(206, 163, 120, 0.22)',
                        }}
                    >
                        <svg
                            className="w-4 h-4 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                        </svg>
                        {distanceBadge}
                    </span>
                </p>
            ) : null}
        </header>
    );
}
