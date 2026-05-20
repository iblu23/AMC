import Link from 'next/link';
import { LocalSeoGlassSurface } from '@/components/local-seo-landing/LocalSeoGlassSurface';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';
import { getLocalSeoLabels } from '@/components/local-seo-landing/localSeoLabels';
import { toLocalePrefixedPath } from '@/lib/localePublicPaths';

interface LocalSeoConsultationCtaProps {
    locale: string;
    title?: string;
    description?: string;
    className?: string;
}

export function LocalSeoConsultationCta({
    locale,
    title,
    description,
    className = '',
}: LocalSeoConsultationCtaProps) {
    const labels = getLocalSeoLabels(locale);
    const bookingHref = toLocalePrefixedPath('/konsultacja', locale);

    return (
        <LocalSeoGlassSurface className={`text-center ${className}`} paddingClassName="p-8 sm:p-10">
            <h2
                className="text-2xl sm:text-3xl font-semibold mb-3"
                style={{ color: LOCAL_SEO_PLUM }}
            >
                {title ?? labels.consultation}
            </h2>
            {description ? (
                <p
                    className="max-w-xl mx-auto text-sm sm:text-base leading-relaxed mb-8"
                    style={{ color: LOCAL_SEO_PLUM_MUTED }}
                >
                    {description}
                </p>
            ) : null}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                    href="tel:+48918202020"
                    className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-white transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.55)] focus-visible:ring-offset-2"
                    style={{
                        background: 'linear-gradient(135deg, rgb(119, 82, 98) 0%, rgb(91, 59, 74) 100%)',
                    }}
                >
                    <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                        />
                    </svg>
                    +48 91 820 20 20
                </a>
                <Link
                    href={bookingHref}
                    className="inline-flex items-center justify-center px-8 py-4 rounded-xl font-semibold transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.45)] focus-visible:ring-offset-2"
                    style={{
                        color: LOCAL_SEO_PLUM,
                        border: '2px solid rgba(119, 82, 98, 0.45)',
                        background: 'rgba(255, 253, 250, 0.65)',
                    }}
                >
                    {labels.bookOnline}
                </Link>
            </div>
        </LocalSeoGlassSurface>
    );
}
