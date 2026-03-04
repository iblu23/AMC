'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCookieConsent } from '@/contexts/CookieConsentContext';
import { CookieSettingsModal } from '@/components/cookies/CookieSettingsModal';

export function CookieBanner() {
    const t = useTranslations('cookies');
    const { showBanner, showSettings, acceptAll, rejectAll, openSettings } = useCookieConsent();

    if (!showBanner && !showSettings) return null;

    return (
        <>
            {showBanner && !showSettings && (
                <div
                    role="dialog"
                    aria-label={t('banner.title')}
                    aria-live="polite"
                    className="fixed bottom-0 inset-x-0 z-[9999] p-4 sm:p-6"
                >
                    <div className="mx-auto max-w-3xl rounded-2xl border border-white/30 bg-gradient-to-br from-white/80 via-white/70 to-white/60 p-6 shadow-2xl backdrop-blur-xl">
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                                {t('banner.title')}
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                                {t('banner.description')}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={acceptAll}
                                className="rounded-full bg-[var(--beige-richest-hex,#cea277)] px-6 py-2.5 text-sm font-semibold tracking-wide text-[var(--dark-plum,#2d202c)] shadow-md transition-all hover:bg-[var(--beige-richest-hex,#cea277)]/90 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/50 focus:ring-offset-2"
                            >
                                {t('banner.acceptAll')}
                            </button>
                            <button
                                type="button"
                                onClick={rejectAll}
                                className="rounded-full border border-[var(--dark-plum,#2d202c)]/20 bg-transparent px-6 py-2.5 text-sm font-medium tracking-wide text-[var(--dark-plum,#2d202c)] transition-all hover:bg-[var(--dark-plum,#2d202c)]/5 focus:outline-none focus:ring-2 focus:ring-[var(--dark-plum,#2d202c)]/20 focus:ring-offset-2"
                            >
                                {t('banner.rejectAll')}
                            </button>
                            <button
                                type="button"
                                onClick={openSettings}
                                className="rounded-full border border-[var(--dark-plum,#2d202c)]/20 bg-transparent px-6 py-2.5 text-sm font-medium tracking-wide text-[var(--dark-plum,#2d202c)] transition-all hover:bg-[var(--dark-plum,#2d202c)]/5 focus:outline-none focus:ring-2 focus:ring-[var(--dark-plum,#2d202c)]/20 focus:ring-offset-2"
                            >
                                {t('banner.customize')}
                            </button>
                        </div>
                        <p className="mt-3 text-xs text-[var(--dark-plum,#2d202c)]/50">
                            {t('banner.policyLink')}{' '}
                            <Link
                                href="/pl/polityka-cookies"
                                className="underline hover:text-[var(--beige-richest-hex,#cea277)]"
                            >
                                {t('banner.policyLinkText')}
                            </Link>
                        </p>
                    </div>
                </div>
            )}
            {showSettings && <CookieSettingsModal />}
        </>
    );
}
