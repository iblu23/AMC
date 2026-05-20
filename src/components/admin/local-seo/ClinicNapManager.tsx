'use client';

import { useState, useEffect, useCallback } from 'react';
import { Save, RefreshCw, MapPin, Phone, Mail, Clock, Globe, AlertCircle, CheckCircle, Sparkles, Loader2 } from 'lucide-react';

interface OpeningHoursEntry {
    dayOfWeek: string | string[];
    opens: string;
    closes: string;
}

interface SocialLinkEntry {
    platform: string;
    url: string;
}

interface ClinicNapData {
    id: number;
    clinicName: string;
    legalName: string | null;
    email: string | null;
    phonePrimary: string | null;
    phonePrimaryFormatted: string | null;
    phoneSecondary: string | null;
    phoneSecondaryFormatted: string | null;
    streetAddress: string | null;
    addressLocality: string | null;
    addressRegion: string | null;
    postalCode: string | null;
    addressCountry: string | null;
    latitude: string | null;
    longitude: string | null;
    openingHours: OpeningHoursEntry[] | null;
    priceRange: string | null;
    foundingDate: string | null;
    mapUrl: string | null;
    logoUrl: string | null;
    socialLinks: SocialLinkEntry[] | null;
    gbpSyncStatus: string | null;
    gbpLastSyncedAt: string | null;
}

const DEFAULT_HOURS: OpeningHoursEntry[] = [
    { dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '17:00' },
];

export default function ClinicNapManager() {
    const [data, setData] = useState<ClinicNapData | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const [form, setForm] = useState({
        clinicName: '',
        legalName: '',
        email: '',
        phonePrimary: '',
        phonePrimaryFormatted: '',
        phoneSecondary: '',
        phoneSecondaryFormatted: '',
        streetAddress: '',
        addressLocality: '',
        addressRegion: '',
        postalCode: '',
        addressCountry: 'PL',
        latitude: '',
        longitude: '',
        priceRange: '$$',
        foundingDate: '',
        mapUrl: '',
        logoUrl: '',
        gbpReviewLink: '',
        socialLinksRaw: JSON.stringify([], null, 2),
        openingHoursRaw: JSON.stringify(DEFAULT_HOURS, null, 2),
    });

    const handleAiFill = async () => {
        setAiLoading(true);
        setError(null);
        setSuccessMsg(null);
        try {
            const res = await fetch('/api/ai/nap-autofill', { method: 'POST' });
            const json = (await res.json()) as {
                success: boolean;
                data?: {
                    clinicName: string; legalName: string; email: string;
                    phonePrimary: string; phonePrimaryFormatted: string;
                    phoneSecondary: string; phoneSecondaryFormatted: string;
                    streetAddress: string; addressLocality: string; addressRegion: string;
                    postalCode: string; addressCountry: string;
                    latitude: string; longitude: string;
                    priceRange: string; foundingDate: string;
                    mapUrl: string; logoUrl: string;
                    openingHoursRaw: string; socialLinksRaw: string;
                };
                error?: string;
            };
            if (!json.success || !json.data) {
                throw new Error(typeof json.error === 'string' ? json.error : 'AI fill failed');
            }
            const d = json.data;
            setForm({
                clinicName: d.clinicName,
                legalName: d.legalName,
                email: d.email,
                phonePrimary: d.phonePrimary,
                phonePrimaryFormatted: d.phonePrimaryFormatted,
                phoneSecondary: d.phoneSecondary,
                phoneSecondaryFormatted: d.phoneSecondaryFormatted,
                streetAddress: d.streetAddress,
                addressLocality: d.addressLocality,
                addressRegion: d.addressRegion,
                postalCode: d.postalCode,
                addressCountry: d.addressCountry,
                latitude: d.latitude,
                longitude: d.longitude,
                priceRange: d.priceRange,
                foundingDate: d.foundingDate,
                mapUrl: d.mapUrl,
                logoUrl: d.logoUrl,
                openingHoursRaw: d.openingHoursRaw,
                socialLinksRaw: d.socialLinksRaw,
                gbpReviewLink: form.gbpReviewLink, // Keep the existing value
            });
            setSuccessMsg('AI filled NAP from clinic data — review and save.');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'AI fill failed');
        } finally {
            setAiLoading(false);
        }
    };

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/clinic-nap');
            const json = (await res.json()) as { success: boolean; data: ClinicNapData | null };
            if (json.success) {
                const d = json.data;
                setData(d);
                setForm({
                    clinicName: d?.clinicName ?? '',
                    legalName: d?.legalName ?? '',
                    email: d?.email ?? '',
                    phonePrimary: d?.phonePrimary ?? '',
                    phonePrimaryFormatted: d?.phonePrimaryFormatted ?? '',
                    phoneSecondary: d?.phoneSecondary ?? '',
                    phoneSecondaryFormatted: d?.phoneSecondaryFormatted ?? '',
                    streetAddress: d?.streetAddress ?? '',
                    addressLocality: d?.addressLocality ?? '',
                    addressRegion: d?.addressRegion ?? '',
                    postalCode: d?.postalCode ?? '',
                    addressCountry: d?.addressCountry ?? 'PL',
                    latitude: d?.latitude ?? '',
                    longitude: d?.longitude ?? '',
                    priceRange: d?.priceRange ?? '$$',
                    foundingDate: d?.foundingDate ?? '',
                    mapUrl: d?.mapUrl ?? '',
                    logoUrl: d?.logoUrl ?? '',
                    gbpReviewLink: (d as unknown as Record<string, string> | null)?.gbpReviewLink ?? '',
                    socialLinksRaw: JSON.stringify(d?.socialLinks ?? [], null, 2),
                    openingHoursRaw: JSON.stringify(d?.openingHours ?? DEFAULT_HOURS, null, 2),
                });
            }
        } catch {
            setError('Failed to load NAP settings');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    const handleSave = async () => {
        setSaving(true);
        setError(null);
        setSuccessMsg(null);

        let openingHours: OpeningHoursEntry[] | null = null;
        let socialLinks: SocialLinkEntry[] | null = null;

        try {
            openingHours = JSON.parse(form.openingHoursRaw) as OpeningHoursEntry[];
        } catch {
            setError('Invalid JSON in Opening Hours');
            setSaving(false);
            return;
        }
        try {
            socialLinks = JSON.parse(form.socialLinksRaw) as SocialLinkEntry[];
        } catch {
            setError('Invalid JSON in Social Links');
            setSaving(false);
            return;
        }

        try {
            const res = await fetch('/api/admin/clinic-nap', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clinicName: form.clinicName || undefined,
                    legalName: form.legalName || null,
                    email: form.email || null,
                    phonePrimary: form.phonePrimary || null,
                    phonePrimaryFormatted: form.phonePrimaryFormatted || null,
                    phoneSecondary: form.phoneSecondary || null,
                    phoneSecondaryFormatted: form.phoneSecondaryFormatted || null,
                    streetAddress: form.streetAddress || null,
                    addressLocality: form.addressLocality || null,
                    addressRegion: form.addressRegion || null,
                    postalCode: form.postalCode || null,
                    addressCountry: form.addressCountry || null,
                    latitude: form.latitude ? parseFloat(form.latitude) : null,
                    longitude: form.longitude ? parseFloat(form.longitude) : null,
                    priceRange: form.priceRange || null,
                    foundingDate: form.foundingDate || null,
                    mapUrl: form.mapUrl || null,
                    logoUrl: form.logoUrl || null,
                    gbpReviewLink: form.gbpReviewLink || null,
                    openingHours,
                    socialLinks,
                }),
            });
            const json = await res.json() as { success: boolean; error?: unknown };
            if (!json.success) {
                // Format error properly - handle Zod validation error objects
                let errorMsg: string;
                if (typeof json.error === 'string') {
                    errorMsg = json.error;
                } else if (json.error && typeof json.error === 'object') {
                    // Handle Zod flattened fieldErrors: { fieldName: [error1, error2] }
                    const fieldErrors = json.error as Record<string, string[] | unknown>;
                    const messages = Object.entries(fieldErrors).map(([field, errs]) => {
                        if (Array.isArray(errs)) {
                            return `${field}: ${errs.join(', ')}`;
                        }
                        return `${field}: ${String(errs)}`;
                    });
                    errorMsg = messages.length > 0 ? messages.join('; ') : 'Validation failed';
                } else {
                    errorMsg = 'Save failed';
                }
                throw new Error(errorMsg);
            }
            setSuccessMsg('NAP settings saved successfully.');
            void load();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Save failed');
        } finally {
            setSaving(false);
        }
    };

    const field = (
        label: string,
        key: keyof typeof form,
        opts?: { placeholder?: string; type?: string }
    ) => (
        <div>
            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">{label}</label>
            <input
                type={opts?.type ?? 'text'}
                value={form[key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                placeholder={opts?.placeholder}
                className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm text-[#2D202C] focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
            />
        </div>
    );

    const gbpStatusColor = {
        ok: 'text-emerald-600',
        nap_drift: 'text-amber-600',
        error: 'text-red-600',
        not_connected: 'text-[#8FA0B4]',
        not_configured: 'text-[#8FA0B4]',
    }[data?.gbpSyncStatus ?? 'not_connected'] ?? 'text-[#8FA0B4]';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-semibold text-[#2D202C]">Clinic NAP Settings</h2>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">
                        Name, Address, Phone — canonical data for schema.org and directory sync.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => void handleAiFill()}
                        disabled={aiLoading || loading || saving}
                        title="Fill all fields using AI from clinic data"
                        className="px-3 py-1.5 rounded-full border border-[#1D5394]/30 bg-[#EAF1FB] text-xs text-[#1D5394] font-medium inline-flex items-center gap-1.5 hover:bg-[#D6E7F8] transition-colors disabled:opacity-50"
                    >
                        {aiLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                        )}
                        {aiLoading ? 'Filling…' : 'AI Fill NAP'}
                    </button>
                    <button
                        onClick={() => void load()}
                        disabled={loading}
                        className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        Reload
                    </button>
                    <button
                        onClick={() => void handleSave()}
                        disabled={saving || loading}
                        className="px-4 py-1.5 rounded-full bg-[#2D202C] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#4A3548] transition-colors disabled:opacity-50"
                    >
                        <Save className="w-3.5 h-3.5" />
                        {saving ? 'Saving…' : 'Save NAP'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                </div>
            )}
            {successMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    {successMsg}
                </div>
            )}

            {/* GBP sync badge */}
            {data && (
                <div className="flex items-center gap-2 text-xs">
                    <Globe className="w-3.5 h-3.5 text-[#8FA0B4]" />
                    <span className="text-[#8FA0B4]">GBP status:</span>
                    <span className={`font-medium ${gbpStatusColor}`}>
                        {data.gbpSyncStatus ?? 'not connected'}
                    </span>
                    {data.gbpLastSyncedAt && (
                        <span className="text-[#8FA0B4]">
                            · last sync {new Date(data.gbpLastSyncedAt).toLocaleDateString('pl-PL')}
                        </span>
                    )}
                </div>
            )}

            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white p-5 space-y-5">
                {/* Identity */}
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        <MapPin className="w-3.5 h-3.5 text-[#CEA277]" /> Identity
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {field('Clinic Name (schema)', 'clinicName', { placeholder: 'ART MEDICAL CENTER AMC' })}
                        {field('Legal Name', 'legalName', { placeholder: 'Art Medical Center AMC' })}
                        {field('Founding Date', 'foundingDate', { placeholder: '2013' })}
                        {field('Price Range', 'priceRange', { placeholder: '$$' })}
                    </div>
                </div>

                {/* Contact */}
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        <Phone className="w-3.5 h-3.5 text-[#CEA277]" /> Contact
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {field('Primary Phone (E.164)', 'phonePrimary', { placeholder: '+48918202020' })}
                        {field('Primary Phone (formatted)', 'phonePrimaryFormatted', { placeholder: '+48 91 820 20 20' })}
                        {field('Secondary Phone (E.164)', 'phoneSecondary', { placeholder: '+48797702401' })}
                        {field('Secondary Phone (formatted)', 'phoneSecondaryFormatted', { placeholder: '+48 797 702 401' })}
                        {field('Email', 'email', { placeholder: 'amc@artmedicalcenter.com', type: 'email' })}
                    </div>
                </div>

                {/* Address */}
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        <Mail className="w-3.5 h-3.5 text-[#CEA277]" /> Address
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {field('Street Address', 'streetAddress', { placeholder: 'Mariana Langiewicza 28/U1' })}
                        {field('City', 'addressLocality', { placeholder: 'Szczecin' })}
                        {field('Region / Voivodeship', 'addressRegion', { placeholder: 'Zachodniopomorskie' })}
                        {field('Postal Code', 'postalCode', { placeholder: '70-263' })}
                        {field('Country Code (ISO)', 'addressCountry', { placeholder: 'PL' })}
                    </div>
                </div>

                {/* Geo */}
                <div>
                    <div className="text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        GeoCoordinates
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        {field('Latitude', 'latitude', { placeholder: '53.42266851384889', type: 'number' })}
                        {field('Longitude', 'longitude', { placeholder: '14.540602253328005', type: 'number' })}
                    </div>
                </div>

                {/* Links */}
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        <Globe className="w-3.5 h-3.5 text-[#CEA277]" /> Links
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {field('Google Maps URL', 'mapUrl', { placeholder: 'https://maps.app.goo.gl/…' })}
                        {field('Logo URL', 'logoUrl', { placeholder: 'https://…/icon-512x512.png' })}
                        {field('GBP Review Link', 'gbpReviewLink', { placeholder: 'https://g.page/.../review' })}
                    </div>
                </div>

                {/* Opening Hours JSON */}
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        <Clock className="w-3.5 h-3.5 text-[#CEA277]" /> Opening Hours (JSON-LD format)
                    </div>
                    <textarea
                        value={form.openingHoursRaw}
                        onChange={(e) => setForm((prev) => ({ ...prev, openingHoursRaw: e.target.value }))}
                        rows={8}
                        spellCheck={false}
                        className="w-full rounded-lg border border-[#E8E3E1] bg-[#FAFBFD] px-3 py-2 text-xs font-mono text-[#2D202C] focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        placeholder={JSON.stringify(DEFAULT_HOURS, null, 2)}
                    />
                    <p className="text-xs text-[#8FA0B4] mt-1">
                        Array of {'{ dayOfWeek, opens, closes }'}. Days can be a string or array of strings.
                    </p>
                </div>

                {/* Social Links JSON */}
                <div>
                    <div className="text-xs font-semibold text-[#2D202C] uppercase tracking-wide mb-3">
                        Social Links (JSON)
                    </div>
                    <textarea
                        value={form.socialLinksRaw}
                        onChange={(e) => setForm((prev) => ({ ...prev, socialLinksRaw: e.target.value }))}
                        rows={6}
                        spellCheck={false}
                        className="w-full rounded-lg border border-[#E8E3E1] bg-[#FAFBFD] px-3 py-2 text-xs font-mono text-[#2D202C] focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        placeholder={'[{"platform":"Facebook","url":"https://www.facebook.com/..."}, ...]'}
                    />
                    <p className="text-xs text-[#8FA0B4] mt-1">
                        Array of {'{ platform, url }'}. Used for schema.org sameAs links.
                    </p>
                </div>
            </div>

            {/* Live JSON-LD preview */}
            <details className="rounded-2xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                <summary className="px-5 py-3 text-xs font-semibold text-[#2D202C] cursor-pointer hover:bg-[#FAFBFD] transition-colors">
                    Preview JSON-LD snippet
                </summary>
                <pre className="px-5 py-4 text-xs font-mono text-[#5A6A7E] overflow-auto max-h-64 bg-[#FAFBFD]">
                    {JSON.stringify(
                        {
                            '@context': 'https://schema.org',
                            '@type': 'MedicalClinic',
                            name: form.clinicName,
                            telephone: form.phonePrimary,
                            email: form.email,
                            address: {
                                '@type': 'PostalAddress',
                                streetAddress: form.streetAddress,
                                addressLocality: form.addressLocality,
                                addressRegion: form.addressRegion,
                                postalCode: form.postalCode,
                                addressCountry: form.addressCountry,
                            },
                            geo: {
                                '@type': 'GeoCoordinates',
                                latitude: form.latitude || undefined,
                                longitude: form.longitude || undefined,
                            },
                            priceRange: form.priceRange,
                            hasMap: form.mapUrl || undefined,
                            foundingDate: form.foundingDate || undefined,
                        },
                        null,
                        2
                    )}
                </pre>
            </details>
        </div>
    );
}
