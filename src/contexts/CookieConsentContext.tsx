'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import {
    type ConsentPreferences,
    type ConsentRegion,
    CONSENT_VERSION,
    DEFAULT_PREFERENCES,
    ACCEPT_ALL_PREFERENCES,
    REJECT_ALL_PREFERENCES,
    EU_EEA_COUNTRIES,
} from '@/lib/cookies/types';
import {
    getStoredConsent,
    setConsentCookie,
    removeConsentCookie,
    logConsentToServer,
} from '@/lib/cookies/consent';

interface CookieConsentState {
    /** Whether the consent banner should be shown */
    showBanner: boolean;
    /** Whether the settings modal is open */
    showSettings: boolean;
    /** Current consent preferences */
    preferences: ConsentPreferences;
    /** Whether consent has been given (cookie exists) */
    hasConsented: boolean;
    /** Detected region */
    region: ConsentRegion;
    /** Accept all cookies */
    acceptAll: () => void;
    /** Reject all non-essential cookies */
    rejectAll: () => void;
    /** Save custom preferences */
    saveCustom: (prefs: ConsentPreferences) => void;
    /** Withdraw consent (reset to defaults, show banner) */
    withdrawConsent: () => void;
    /** Open the settings modal */
    openSettings: () => void;
    /** Close the settings modal */
    closeSettings: () => void;
}

const CookieConsentContext = createContext<CookieConsentState | null>(null);

export function useCookieConsent(): CookieConsentState {
    const ctx = useContext(CookieConsentContext);
    if (!ctx) {
        throw new Error('useCookieConsent must be used within CookieConsentProvider');
    }
    return ctx;
}

function detectRegionFromCountry(country: string | null): ConsentRegion {
    if (!country) return 'unknown';
    return EU_EEA_COUNTRIES.has(country.toUpperCase()) ? 'eu' : 'non-eu';
}

interface CookieConsentProviderProps {
    children: ReactNode;
    geoCountry?: string | null;
}

export function CookieConsentProvider({ children, geoCountry }: CookieConsentProviderProps) {
    const [showBanner, setShowBanner] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [preferences, setPreferences] = useState<ConsentPreferences>(DEFAULT_PREFERENCES);
    const [hasConsented, setHasConsented] = useState(false);
    const region = useMemo(() => detectRegionFromCountry(geoCountry ?? null), [geoCountry]);

    useEffect(() => {
        const stored = getStoredConsent();
        if (stored && stored.consentVersion === CONSENT_VERSION) {
            setPreferences(stored.preferences);
            setHasConsented(true);
            setShowBanner(false);
        } else {
            if (region === 'non-eu') {
                // Non-EU: implied consent, but still show a minimal notice
                setPreferences(ACCEPT_ALL_PREFERENCES);
                setHasConsented(false);
            } else {
                // EU/unknown: strict opt-in required
                setPreferences(DEFAULT_PREFERENCES);
                setHasConsented(false);
            }
            setShowBanner(true);
        }
    }, [region]);

    const acceptAll = useCallback(() => {
        const consent = setConsentCookie(ACCEPT_ALL_PREFERENCES, region);
        setPreferences(ACCEPT_ALL_PREFERENCES);
        setHasConsented(true);
        setShowBanner(false);
        setShowSettings(false);
        void logConsentToServer(consent, 'accept_all');
    }, [region]);

    const rejectAll = useCallback(() => {
        const consent = setConsentCookie(REJECT_ALL_PREFERENCES, region);
        setPreferences(REJECT_ALL_PREFERENCES);
        setHasConsented(true);
        setShowBanner(false);
        setShowSettings(false);
        void logConsentToServer(consent, 'reject_all');
    }, [region]);

    const saveCustom = useCallback(
        (prefs: ConsentPreferences) => {
            const safe = { ...prefs, essential: true };
            const consent = setConsentCookie(safe, region);
            setPreferences(safe);
            setHasConsented(true);
            setShowBanner(false);
            setShowSettings(false);
            void logConsentToServer(consent, 'custom');
        },
        [region]
    );

    const withdrawConsent = useCallback(() => {
        const stored = getStoredConsent();
        removeConsentCookie();
        setPreferences(DEFAULT_PREFERENCES);
        setHasConsented(false);
        setShowBanner(true);
        if (stored) {
            void logConsentToServer(stored, 'withdraw');
        }
    }, []);

    const openSettings = useCallback(() => {
        setShowSettings(true);
    }, []);

    const closeSettings = useCallback(() => {
        setShowSettings(false);
    }, []);

    const value = useMemo<CookieConsentState>(
        () => ({
            showBanner,
            showSettings,
            preferences,
            hasConsented,
            region,
            acceptAll,
            rejectAll,
            saveCustom,
            withdrawConsent,
            openSettings,
            closeSettings,
        }),
        [
            showBanner,
            showSettings,
            preferences,
            hasConsented,
            region,
            acceptAll,
            rejectAll,
            saveCustom,
            withdrawConsent,
            openSettings,
            closeSettings,
        ]
    );

    return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}
