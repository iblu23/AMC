'use client';

import { useState, useEffect, useCallback } from 'react';
import { Shield, Cookie, BarChart3, Heart, Megaphone, X, Check } from 'lucide-react';

const CONSENT_VERSION = '1.0';
const CONSENT_STORAGE_KEY = 'amc-consent-v1';

interface ConsentState {
    functional: boolean;
    analytics: boolean;
    medicalData: boolean;
    marketing: boolean;
    version: string;
    timestamp: string;
}

const DEFAULT_CONSENT: ConsentState = {
    functional: true,
    analytics: false,
    medicalData: false,
    marketing: false,
    version: CONSENT_VERSION,
    timestamp: '',
};

async function saveConsentToServer(consent: ConsentState): Promise<void> {
    try {
        const sessionId = getOrCreateSessionId();
        const types = Object.entries(consent)
            .filter(([key]) =>
                ['functional', 'analytics', 'medicalData', 'marketing'].includes(key)
            )
            .map(([type, granted]) => ({ type, granted }));

        await fetch('/api/consent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sessionId,
                consents: types,
                version: CONSENT_VERSION,
            }),
        });
    } catch {
        // Non-blocking — consent is also stored client-side
    }
}

function getOrCreateSessionId(): string {
    if (typeof window === 'undefined') return 'ssr';
    let id = sessionStorage.getItem('amc-session-id');
    if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem('amc-session-id', id);
    }
    return id;
}

export default function ConsentBanner() {
    const [visible, setVisible] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [consent, setConsent] = useState<ConsentState>(DEFAULT_CONSENT);

    useEffect(() => {
        const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
        if (!stored) {
            setVisible(true);
            return;
        }
        try {
            const parsed = JSON.parse(stored) as ConsentState;
            if (parsed.version !== CONSENT_VERSION) {
                setVisible(true);
                return;
            }
            setConsent(parsed);
        } catch {
            setVisible(true);
        }
    }, []);

    const saveConsent = useCallback((state: ConsentState) => {
        const final = { ...state, timestamp: new Date().toISOString(), version: CONSENT_VERSION };
        localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(final));
        setConsent(final);
        setVisible(false);
        saveConsentToServer(final);
    }, []);

    const acceptAll = useCallback(() => {
        saveConsent({
            ...consent,
            functional: true,
            analytics: true,
            medicalData: true,
            marketing: true,
        });
    }, [consent, saveConsent]);

    const acceptSelected = useCallback(() => {
        saveConsent(consent);
    }, [consent, saveConsent]);

    const rejectAll = useCallback(() => {
        saveConsent({ ...DEFAULT_CONSENT, functional: true });
    }, [saveConsent]);

    if (!visible) return null;

    const categories = [
        {
            key: 'functional' as const,
            label: 'Funkcjonalne',
            labelEn: 'Functional',
            icon: Cookie,
            description: 'Niezbędne do prawidłowego działania strony.',
            required: true,
        },
        {
            key: 'analytics' as const,
            label: 'Analityczne',
            labelEn: 'Analytics',
            icon: BarChart3,
            description: 'Pomagają nam zrozumieć, jak korzystasz ze strony.',
            required: false,
        },
        {
            key: 'medicalData' as const,
            label: 'Dane medyczne',
            labelEn: 'Medical Data',
            icon: Heart,
            description: 'Przetwarzanie danych zdrowotnych zgodnie z RODO Art. 9.',
            required: false,
        },
        {
            key: 'marketing' as const,
            label: 'Marketingowe',
            labelEn: 'Marketing',
            icon: Megaphone,
            description: 'Personalizacja treści i reklam.',
            required: false,
        },
    ];

    return (
        <div className="fixed inset-x-0 bottom-0 z-[9999] p-4 sm:p-6">
            <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-gray-950/95 p-6 shadow-2xl backdrop-blur-xl">
                {/* Header */}
                <div className="mb-4 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
                            <Shield className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">
                                Prywatność i cookies
                            </h3>
                            <p className="text-xs text-gray-400">
                                RODO / GDPR Compliance v{CONSENT_VERSION}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={rejectAll}
                        className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-white/5 hover:text-gray-300"
                        aria-label="Zamknij"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <p className="mb-4 text-sm leading-relaxed text-gray-300">
                    Używamy plików cookies i podobnych technologii, aby zapewnić najwyższy standard
                    bezpieczeństwa Twoich danych medycznych. Możesz wybrać, na jakie kategorie
                    wyrażasz zgodę.
                </p>

                {/* Granular controls */}
                {showDetails && (
                    <div className="mb-4 space-y-3">
                        {categories.map(({ key, label, icon: Icon, description, required }) => (
                            <label
                                key={key}
                                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                                    consent[key]
                                        ? 'border-purple-500/30 bg-purple-500/5'
                                        : 'border-white/5 bg-white/[0.02]'
                                } ${required ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:border-white/10'}`}
                            >
                                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5">
                                    <Icon className="h-4 w-4 text-gray-400" />
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-white">
                                            {label}
                                        </span>
                                        {required && (
                                            <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                                                Wymagane
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-0.5 text-xs text-gray-500">{description}</p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={consent[key]}
                                    disabled={required}
                                    onChange={(e) =>
                                        setConsent((prev) => ({ ...prev, [key]: e.target.checked }))
                                    }
                                    className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-purple-500 focus:ring-purple-500"
                                />
                            </label>
                        ))}
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={acceptAll}
                        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-5 py-2.5 text-sm font-medium text-white shadow-lg transition-all hover:shadow-purple-500/25"
                    >
                        <Check className="h-4 w-4" />
                        Akceptuj wszystkie
                    </button>
                    <button
                        onClick={acceptSelected}
                        className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-gray-300 transition-colors hover:bg-white/10"
                    >
                        Zapisz wybrane
                    </button>
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        className="px-3 py-2.5 text-sm text-gray-500 transition-colors hover:text-gray-300"
                    >
                        {showDetails ? 'Ukryj szczegóły' : 'Dostosuj'}
                    </button>
                    <button
                        onClick={rejectAll}
                        className="px-3 py-2.5 text-sm text-gray-500 transition-colors hover:text-gray-300"
                    >
                        Odrzuć opcjonalne
                    </button>
                </div>

                <p className="mt-3 text-[10px] text-gray-600">
                    Art Medical Center Sp. z o.o. — Dane przetwarzane zgodnie z RODO (EU 2016/679).
                    Masz prawo do wycofania zgody w dowolnym momencie.{' '}
                    <a href="/pl/polityka-prywatnosci" className="text-purple-400 hover:underline">
                        Polityka prywatności
                    </a>
                </p>
            </div>
        </div>
    );
}
