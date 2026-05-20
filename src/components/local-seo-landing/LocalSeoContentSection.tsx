import type { ReactNode } from 'react';
import { LocalSeoGlassSurface } from '@/components/local-seo-landing/LocalSeoGlassSurface';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';

interface LocalSeoContentSectionProps {
    title?: string;
    children: ReactNode;
    className?: string;
    speakable?: boolean;
}

/** Primary prose block inside glass — for summaries and AI location variants. */
export function LocalSeoContentSection({
    title,
    children,
    className = '',
    speakable = true,
}: LocalSeoContentSectionProps) {
    return (
        <LocalSeoGlassSurface className={className} paddingClassName="p-6 sm:p-8 lg:p-10">
            {title ? (
                <h2
                    className="text-2xl sm:text-3xl font-semibold mb-5 text-center sm:text-left"
                    style={{ color: LOCAL_SEO_PLUM }}
                >
                    {title}
                </h2>
            ) : null}
            <div
                className={`text-sm sm:text-base leading-relaxed space-y-4 ${speakable ? 'speakable prose-speakable' : ''}`}
                style={{ color: LOCAL_SEO_PLUM_MUTED }}
            >
                {children}
            </div>
        </LocalSeoGlassSurface>
    );
}
