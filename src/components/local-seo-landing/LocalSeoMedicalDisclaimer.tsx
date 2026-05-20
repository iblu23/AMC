import { LocalSeoGlassSurface } from '@/components/local-seo-landing/LocalSeoGlassSurface';
import { LOCAL_SEO_PLUM, LOCAL_SEO_PLUM_MUTED } from '@/components/local-seo-landing/glassTokens';
import { getLocalSeoLabels } from '@/components/local-seo-landing/localSeoLabels';

interface LocalSeoMedicalDisclaimerProps {
    locale: string;
    className?: string;
}

export function LocalSeoMedicalDisclaimer({ locale, className = '' }: LocalSeoMedicalDisclaimerProps) {
    const labels = getLocalSeoLabels(locale);

    return (
        <LocalSeoGlassSurface
            className={className}
            paddingClassName="p-5 sm:p-6"
            style={{
                border: '1px solid rgba(206, 163, 120, 0.28)',
                background: `linear-gradient(
                    160deg,
                    rgba(255, 250, 242, 0.82) 0%,
                    rgba(252, 245, 235, 0.78) 100%
                )`,
            }}
        >
            <h3
                className="font-semibold mb-2 flex items-center gap-2 text-sm sm:text-base"
                style={{ color: LOCAL_SEO_PLUM }}
            >
                <svg
                    className="w-5 h-5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                </svg>
                {labels.medicalDisclaimerTitle}
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: LOCAL_SEO_PLUM_MUTED }}>
                {labels.medicalDisclaimerBody}
            </p>
        </LocalSeoGlassSurface>
    );
}
