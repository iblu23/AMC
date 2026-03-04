export type CookieCategory = 'essential' | 'functional' | 'analytics' | 'marketing';

export type ConsentPreferences = Record<CookieCategory, boolean>;

export type ConsentRegion = 'eu' | 'non-eu' | 'unknown';

export interface ConsentRecord {
    consentId: string;
    visitorId: string;
    preferences: ConsentPreferences;
    region: ConsentRegion;
    ipCountry: string | null;
    userAgent: string | null;
    consentVersion: string;
    action: 'accept_all' | 'reject_all' | 'custom' | 'withdraw';
    createdAt: string;
}

export interface StoredConsent {
    preferences: ConsentPreferences;
    consentId: string;
    consentVersion: string;
    timestamp: number;
    region: ConsentRegion;
}

export const CONSENT_COOKIE_NAME = 'amc_cookie_consent';
export const CONSENT_VERSION = '1.0';

export const DEFAULT_PREFERENCES: ConsentPreferences = {
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
};

export const ACCEPT_ALL_PREFERENCES: ConsentPreferences = {
    essential: true,
    functional: true,
    analytics: true,
    marketing: true,
};

export const REJECT_ALL_PREFERENCES: ConsentPreferences = {
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
};

/** EU/EEA countries that require strict GDPR consent */
export const EU_EEA_COUNTRIES = new Set([
    'AT',
    'BE',
    'BG',
    'HR',
    'CY',
    'CZ',
    'DK',
    'EE',
    'FI',
    'FR',
    'DE',
    'GR',
    'HU',
    'IE',
    'IT',
    'LV',
    'LT',
    'LU',
    'MT',
    'NL',
    'PL',
    'PT',
    'RO',
    'SK',
    'SI',
    'ES',
    'SE',
    'IS',
    'LI',
    'NO', // EEA
    'GB',
    'CH', // UK GDPR + Swiss DPA
]);
