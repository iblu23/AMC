import type { CSSProperties, ReactNode } from 'react';
import {
    LOCAL_SEO_DECORATIVE_LINE,
    LOCAL_SEO_GLASS_SURFACE_STYLE,
} from '@/components/local-seo-landing/glassTokens';

interface LocalSeoGlassSurfaceProps {
    children: ReactNode;
    className?: string;
    /** Inner padding utility classes */
    paddingClassName?: string;
    style?: CSSProperties;
    as?: 'div' | 'section' | 'article';
}

/**
 * Server-safe glass panel — same visual language as SectionIntroPanel / marketing pages.
 */
export function LocalSeoGlassSurface({
    children,
    className = '',
    paddingClassName = 'p-6 sm:p-8',
    style,
    as: Tag = 'div',
}: LocalSeoGlassSurfaceProps) {
    return (
        <Tag
            className={`relative overflow-hidden rounded-[2rem] ${className}`}
            style={{ ...LOCAL_SEO_GLASS_SURFACE_STYLE, ...style }}
        >
            <div
                aria-hidden
                className="absolute top-0 inset-x-0 h-px pointer-events-none"
                style={{ background: LOCAL_SEO_DECORATIVE_LINE }}
            />
            <div
                aria-hidden
                className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                style={{ background: LOCAL_SEO_DECORATIVE_LINE }}
            />
            <div
                aria-hidden
                className="absolute inset-0 rounded-[2rem] pointer-events-none"
                style={{
                    background:
                        'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.22) 0%, transparent 58%)',
                }}
            />
            <div className={`relative z-10 ${paddingClassName}`}>{children}</div>
        </Tag>
    );
}
