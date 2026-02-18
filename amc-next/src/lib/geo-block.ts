/**
 * EU Geo-Blocking — GDPR compliance
 * Blocks non-EU IPs from accessing patient data endpoints.
 * Public marketing pages remain accessible worldwide.
 */

const EU_COUNTRIES = new Set([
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
    // EEA + UK + CH (commonly included for medical data)
    'IS',
    'LI',
    'NO',
    'GB',
    'CH',
]);

const PATIENT_DATA_PATHS = [
    '/api/patients',
    '/api/patient-data',
    '/api/bookings',
    '/api/payments',
    '/api/data-erasure',
];

export function isEuCountry(countryCode: string | null): boolean {
    if (!countryCode) return false;
    return EU_COUNTRIES.has(countryCode.toUpperCase());
}

export function requiresGeoBlock(pathname: string): boolean {
    return PATIENT_DATA_PATHS.some((path) => pathname.startsWith(path));
}

export function shouldBlockRequest(pathname: string, countryCode: string | null): boolean {
    if (!requiresGeoBlock(pathname)) return false;
    if (!countryCode) return false; // Allow if geo header missing (local dev)
    return !isEuCountry(countryCode);
}

export function getGeoBlockReason(countryCode: string | null): string {
    return `Access to patient data is restricted to EU/EEA countries. Detected country: ${countryCode || 'unknown'}`;
}
