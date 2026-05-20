import { LocalSeoGlassSurface } from '@/components/local-seo-landing/LocalSeoGlassSurface';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';
import { getLocalSeoLabels } from '@/components/local-seo-landing/localSeoLabels';

interface LocalSeoLocationGridProps {
    locale: string;
    parkingInfo?: string | null;
    publicTransportInfo?: string | null;
    accommodationInfo?: string | null;
    className?: string;
}

function LocationIcon({ type }: { type: 'parking' | 'transport' | 'accommodation' }) {
    const paths = {
        parking: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 10l7-7m0 0l7 7m-7-7v18"
            />
        ),
        transport: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
            />
        ),
        accommodation: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
        ),
    };

    return (
        <div
            className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{
                background: 'linear-gradient(135deg, rgba(119,82,98,0.12) 0%, rgba(206,163,120,0.18) 100%)',
                border: '1px solid rgba(206, 163, 120, 0.25)',
            }}
            aria-hidden
        >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: LOCAL_SEO_PLUM }}>
                {paths[type]}
            </svg>
        </div>
    );
}

export function LocalSeoLocationGrid({
    locale,
    parkingInfo,
    publicTransportInfo,
    accommodationInfo,
    className = '',
}: LocalSeoLocationGridProps) {
    const labels = getLocalSeoLabels(locale);
    const items = [
        parkingInfo ? { key: 'parking' as const, title: labels.parking, body: parkingInfo } : null,
        publicTransportInfo
            ? { key: 'transport' as const, title: labels.transport, body: publicTransportInfo }
            : null,
        accommodationInfo
            ? { key: 'accommodation' as const, title: labels.accommodation, body: accommodationInfo }
            : null,
    ].filter(Boolean);

    if (items.length === 0) {
        return null;
    }

    return (
        <div
            className={`grid md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}
        >
            {items.map((item) =>
                item ? (
                    <LocalSeoGlassSurface key={item.key} paddingClassName="p-5 sm:p-6">
                        <div className="flex gap-4">
                            <LocationIcon type={item.key} />
                            <div>
                                <h4
                                    className="font-semibold text-base mb-2"
                                    style={{ color: LOCAL_SEO_PLUM }}
                                >
                                    {item.title}
                                </h4>
                                <p className="text-sm leading-relaxed" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                                    {item.body}
                                </p>
                            </div>
                        </div>
                    </LocalSeoGlassSurface>
                ) : null
            )}
        </div>
    );
}
