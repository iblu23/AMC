'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCookieConsent } from '@/contexts/CookieConsentContext';
import type { CookieCategory, ConsentPreferences } from '@/lib/cookies/types';

const CONFIGURABLE_CATEGORIES: { key: CookieCategory; locked: boolean }[] = [
    { key: 'essential', locked: true },
    { key: 'functional', locked: false },
    { key: 'analytics', locked: false },
    { key: 'marketing', locked: false },
];

export function CookieSettingsModal() {
    const t = useTranslations('cookies');
    const { preferences, saveCustom, closeSettings, acceptAll, rejectAll } = useCookieConsent();
    const [draft, setDraft] = useState<ConsentPreferences>({ ...preferences });

    function toggleCategory(key: CookieCategory) {
        if (key === 'essential') return;
        setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
    }

    function handleSave() {
        saveCustom(draft);
    }

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div
                role="dialog"
                aria-label={t('settings.title')}
                aria-modal="true"
                className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/30 bg-gradient-to-br from-white/90 via-white/85 to-white/80 p-6 shadow-2xl backdrop-blur-xl"
            >
                <div className="mb-5 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-[var(--dark-plum,#2d202c)] font-[family-name:var(--font-heading)]">
                        {t('settings.title')}
                    </h2>
                    <button
                        type="button"
                        onClick={closeSettings}
                        className="rounded-full p-1.5 text-[var(--dark-plum,#2d202c)]/60 hover:bg-[var(--dark-plum,#2d202c)]/10 transition-colors"
                        aria-label={t('settings.close')}
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <p className="mb-5 text-sm text-[var(--dark-plum,#2d202c)]/70 leading-relaxed">
                    {t('settings.description')}
                </p>

                <div className="space-y-4">
                    {CONFIGURABLE_CATEGORIES.map(({ key, locked }) => (
                        <div
                            key={key}
                            className="rounded-xl border border-[var(--dark-plum,#2d202c)]/10 bg-white/50 p-4"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex-1 pr-4">
                                    <h3 className="text-sm font-semibold text-[var(--dark-plum,#2d202c)]">
                                        {t(`categories.${key}.title`)}
                                    </h3>
                                    <p className="mt-1 text-xs text-[var(--dark-plum,#2d202c)]/60 leading-relaxed">
                                        {t(`categories.${key}.description`)}
                                    </p>
                                </div>
                                <label className="relative inline-flex cursor-pointer items-center">
                                    <input
                                        type="checkbox"
                                        checked={draft[key]}
                                        disabled={locked}
                                        onChange={() => toggleCategory(key)}
                                        className="peer sr-only"
                                        aria-label={t(`categories.${key}.title`)}
                                    />
                                    <div
                                        className={`h-6 w-11 rounded-full transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5 ${
                                            locked
                                                ? 'bg-[var(--beige-richest-hex,#cea277)]/60 cursor-not-allowed'
                                                : 'bg-[var(--dark-plum,#2d202c)]/20 peer-checked:bg-[var(--beige-richest-hex,#cea277)]'
                                        }`}
                                    />
                                    {locked && (
                                        <span className="ml-2 text-xs text-[var(--dark-plum,#2d202c)]/40">
                                            {t('settings.alwaysOn')}
                                        </span>
                                    )}
                                </label>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={handleSave}
                        className="rounded-full bg-[var(--beige-richest-hex,#cea277)] px-6 py-2.5 text-sm font-semibold tracking-wide text-[var(--dark-plum,#2d202c)] shadow-md transition-all hover:bg-[var(--beige-richest-hex,#cea277)]/90 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/50 focus:ring-offset-2"
                    >
                        {t('settings.savePreferences')}
                    </button>
                    <button
                        type="button"
                        onClick={acceptAll}
                        className="rounded-full border border-[var(--dark-plum,#2d202c)]/20 bg-transparent px-6 py-2.5 text-sm font-medium tracking-wide text-[var(--dark-plum,#2d202c)] transition-all hover:bg-[var(--dark-plum,#2d202c)]/5 focus:outline-none focus:ring-2 focus:ring-[var(--dark-plum,#2d202c)]/20 focus:ring-offset-2"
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
                </div>
            </div>
        </div>
    );
}
