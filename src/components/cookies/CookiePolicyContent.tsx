'use client';

import { useTranslations } from 'next-intl';
import { useCookieConsent } from '@/contexts/CookieConsentContext';

export function CookiePolicyContent() {
    const t = useTranslations('cookiePolicy');
    const { openSettings, hasConsented, preferences } = useCookieConsent();

    return (
        <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
            <h1 className="mb-8 text-3xl font-bold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)] sm:text-4xl">
                {t('title')}
            </h1>
            <p className="mb-4 text-sm text-[var(--dark-plum,#2d202c)]/60">{t('lastUpdated')}</p>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('whatAreCookies.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('whatAreCookies.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('howWeUse.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('howWeUse.content')}
                </p>
            </section>

            <section className="mb-8">
                <h2 className="mb-4 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('categories.title')}
                </h2>

                <div className="space-y-4">
                    {(['essential', 'functional', 'analytics', 'marketing'] as const).map((cat) => (
                        <div
                            key={cat}
                            className="rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-4"
                        >
                            <h3 className="text-sm font-semibold text-[var(--dark-plum,#2d202c)]">
                                {t(`categories.${cat}.title`)}
                            </h3>
                            <p className="mt-1 text-xs text-[var(--dark-plum,#2d202c)]/60 leading-relaxed">
                                {t(`categories.${cat}.description`)}
                            </p>
                            <p className="mt-2 text-xs text-[var(--dark-plum,#2d202c)]/40">
                                {t(`categories.${cat}.examples`)}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('manageConsent.title')}
                </h2>
                <p className="mb-4 text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('manageConsent.content')}
                </p>

                {hasConsented && (
                    <div className="mb-4 rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-4">
                        <h3 className="mb-2 text-sm font-semibold text-[var(--dark-plum,#2d202c)]">
                            {t('manageConsent.currentStatus')}
                        </h3>
                        <ul className="space-y-1 text-xs text-[var(--dark-plum,#2d202c)]/70">
                            <li>{t('manageConsent.essential')}: ✓</li>
                            <li>
                                {t('manageConsent.functional')}:{' '}
                                {preferences.functional ? '✓' : '✗'}
                            </li>
                            <li>
                                {t('manageConsent.analytics')}: {preferences.analytics ? '✓' : '✗'}
                            </li>
                            <li>
                                {t('manageConsent.marketing')}: {preferences.marketing ? '✓' : '✗'}
                            </li>
                        </ul>
                    </div>
                )}

                <button
                    type="button"
                    onClick={openSettings}
                    className="rounded-full bg-[var(--beige-richest-hex,#cea277)] px-6 py-2.5 text-sm font-medium tracking-wide text-white shadow-md transition-all hover:bg-[var(--beige-richest-hex,#cea277)]/90 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/50 focus:ring-offset-2"
                >
                    {t('manageConsent.changePreferences')}
                </button>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('thirdParty.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('thirdParty.content')}
                </p>
                <ul className="mt-3 list-disc pl-5 text-sm text-[var(--dark-plum,#2d202c)]/70 space-y-1">
                    <li>Google Analytics (Google LLC)</li>
                    <li>PostHog (PostHog Inc.)</li>
                    <li>Mixpanel (Mixpanel Inc.)</li>
                    <li>Hotjar (Hotjar Ltd.)</li>
                    <li>ContentSquare (ContentSquare SAS)</li>
                    <li>Vercel Analytics (Vercel Inc.)</li>
                </ul>
            </section>

            <section className="mb-8">
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('rights.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('rights.content')}
                </p>
            </section>

            <section>
                <h2 className="mb-3 text-xl font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                    {t('contact.title')}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--dark-plum,#2d202c)]/80">
                    {t('contact.content')}
                </p>
            </section>
        </article>
    );
}
