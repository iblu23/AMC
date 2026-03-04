import {
    type ConsentPreferences,
    type StoredConsent,
    type ConsentRegion,
    CONSENT_COOKIE_NAME,
    CONSENT_VERSION,
    DEFAULT_PREFERENCES,
} from './types';

function generateConsentId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getStoredConsent(): StoredConsent | null {
    if (typeof document === 'undefined') return null;

    try {
        const raw = document.cookie
            .split('; ')
            .find((c) => c.startsWith(`${CONSENT_COOKIE_NAME}=`));
        if (!raw) return null;

        const value = decodeURIComponent(raw.split('=')[1]);
        const parsed = JSON.parse(value) as StoredConsent;

        if (!parsed.preferences || !parsed.consentId) return null;
        if (parsed.consentVersion !== CONSENT_VERSION) return null;

        return parsed;
    } catch {
        return null;
    }
}

export function setConsentCookie(
    preferences: ConsentPreferences,
    region: ConsentRegion
): StoredConsent {
    const consent: StoredConsent = {
        preferences: { ...preferences, essential: true },
        consentId: generateConsentId(),
        consentVersion: CONSENT_VERSION,
        timestamp: Date.now(),
        region,
    };

    const maxAge = 365 * 24 * 60 * 60;
    const encoded = encodeURIComponent(JSON.stringify(consent));
    document.cookie = `${CONSENT_COOKIE_NAME}=${encoded}; path=/; max-age=${maxAge}; SameSite=Lax; Secure`;

    return consent;
}

export function removeConsentCookie(): void {
    document.cookie = `${CONSENT_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax; Secure`;
}

export function hasConsentFor(category: keyof ConsentPreferences): boolean {
    const stored = getStoredConsent();
    if (!stored) return category === 'essential';
    return stored.preferences[category] ?? false;
}

export function getEffectivePreferences(): ConsentPreferences {
    const stored = getStoredConsent();
    return stored?.preferences ?? DEFAULT_PREFERENCES;
}

export async function logConsentToServer(
    consent: StoredConsent,
    action: 'accept_all' | 'reject_all' | 'custom' | 'withdraw'
): Promise<void> {
    try {
        await fetch('/api/consent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                consentId: consent.consentId,
                preferences: consent.preferences,
                region: consent.region,
                consentVersion: consent.consentVersion,
                action,
            }),
            keepalive: true,
        });
    } catch {
        // Consent logging is best-effort; do not block UX
    }
}
