import { getTranslations } from 'next-intl/server';

/* Tokens aligned with legacy FeaturedProcedures / FuturisticHeroPanel */
const PLUM_BORDER_GRADIENT =
    'linear-gradient(148deg, rgba(91, 59, 74, 0.75) 0%, rgba(119, 82, 98, 0.75) 18%, rgba(151, 124, 137, 0.75) 38%, rgba(174, 145, 157, 0.75) 50%, rgba(151, 124, 137, 0.75) 62%, rgba(134, 104, 119, 0.75) 82%, rgba(63, 33, 46, 0.75) 100%)';

const SECTION_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const SECTION_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.42)';

const WARM_GLASS_BG =
    'linear-gradient(160deg, rgba(255, 253, 250, 0.78) 0%, rgba(252, 248, 242, 0.74) 45%, rgba(250, 245, 238, 0.70) 100%)';

/**
 * Static replica of the former FeaturedProcedures section header (glass intro only).
 * The carousel was removed; this preserves the editorial block and landmark for the home narrative.
 */
export async function HomeRecommendedIntro() {
    const t = await getTranslations('home');

    return (
        <section
            className="relative w-full mb-10 sm:mb-12"
            aria-labelledby="home-recommended-heading"
        >
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                    borderRadius: '2rem',
                    padding: '5px',
                    background: PLUM_BORDER_GRADIENT,
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    zIndex: 10,
                }}
            />

            <div
                className="relative overflow-hidden rounded-[2rem]"
                style={{
                    background: WARM_GLASS_BG,
                    backdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
                    WebkitBackdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
                    border: '1px solid rgba(206, 163, 120, 0.18)',
                    boxShadow:
                        '0 1px 0 rgba(255,255,255,0.88) inset, 0 6px 28px rgba(0,0,0,0.05)',
                    zIndex: 2,
                }}
            >
                <div
                    aria-hidden
                    className="absolute top-0 inset-x-0 h-px pointer-events-none"
                    style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                />
                <div
                    aria-hidden
                    className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                    style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                />
                <div
                    aria-hidden
                    className="absolute inset-0 rounded-[2rem] pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                    }}
                />

                <div className="relative z-10 p-8 md:p-10 lg:p-12">
                    <div className="space-y-7">
                        <div className="flex items-center justify-center gap-3">
                            <div
                                className="h-px w-8"
                                style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                            />
                            <span
                                className="font-sans text-xs font-medium uppercase"
                                style={{
                                    letterSpacing: '0.22em',
                                    color: 'rgba(46, 25, 43, 0.55)',
                                }}
                            >
                                {t('recommended.tag')}
                            </span>
                            <div
                                className="h-px w-8"
                                style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                            />
                        </div>

                        <h2
                            id="home-recommended-heading"
                            className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-tight text-center text-[rgb(119,82,98)]"
                        >
                            {t('recommended.title.regular')}{' '}
                            <span className="text-[rgb(119,82,98)]">
                                {t('recommended.title.highlight')}
                            </span>
                        </h2>

                        <div className="flex justify-center">
                            <div
                                className="h-px w-24 rounded-full transition-opacity duration-200 ease-in-out"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.5) 25%, rgba(91, 59, 74, 0.7) 50%, rgba(119, 82, 98, 0.5) 75%, transparent 100%)',
                                }}
                            />
                        </div>

                        <p
                            className="text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-light text-center"
                            style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                        >
                            {t('recommended.subtitle')}
                        </p>

                        <div className="flex justify-center">
                            <div className="flex items-center gap-2.5">
                                <div
                                    className="h-px w-8"
                                    style={{
                                        background:
                                            'linear-gradient(to right, transparent, rgba(143, 116, 129, 0.30))',
                                    }}
                                />
                                <div
                                    className="w-1 h-1 rotate-45"
                                    style={{ background: SECTION_DECORATIVE_DOT_COLOR }}
                                />
                                <div
                                    className="h-px w-8"
                                    style={{
                                        background:
                                            'linear-gradient(to left, transparent, rgba(143, 116, 129, 0.30))',
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
