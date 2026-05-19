'use client';

import { useState } from 'react';
import { Code, Link2, Eye, Copy, CheckCircle, FileJson } from 'lucide-react';
import type { SchemaMarkupConfig, UrlConfig, WizardDoctor, WizardProcedure } from '../types';
import type { InferSelectModel } from 'drizzle-orm';
import type { locations } from '@/db/schema';

// Infer Location type from schema
type Location = InferSelectModel<typeof locations>;

interface SchemaMarkupStepProps {
    config: SchemaMarkupConfig;
    urlConfig: UrlConfig;
    onConfigChange: (config: Partial<SchemaMarkupConfig>) => void;
    onUrlConfigChange: (config: Partial<UrlConfig>) => void;
    generatedSlug: string;
    onRegenerateSlug: () => void;
    location: Location | null;
    doctor: WizardDoctor | null;
    procedure: WizardProcedure | null;
}

type SchemaTab = 'localbusiness' | 'organization' | 'service' | 'url' | 'preview';

export function SchemaMarkupStep({
    config,
    urlConfig,
    onConfigChange,
    onUrlConfigChange,
    generatedSlug,
    onRegenerateSlug,
    location,
    doctor,
    procedure,
}: SchemaMarkupStepProps) {
    const [activeTab, setActiveTab] = useState<SchemaTab>('localbusiness');
    const [copied, setCopied] = useState(false);

    const handleCopySchema = () => {
        navigator.clipboard.writeText(JSON.stringify(generateFullSchema(), null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const generateFullSchema = () => {
        const baseUrl = 'https://artmedicalcenter.pl';
        const pageUrl = `${baseUrl}/locations/${urlConfig.locationSlug}/${generatedSlug}`;

        return {
            '@context': 'https://schema.org',
            '@graph': [
                // 1. LocalBusiness (Core Entity - #business)
                {
                    '@type': 'MedicalClinic',
                    '@id': `${pageUrl}${config.entityIds.business}`,
                    name: `${config.localBusiness.name} — ${location?.name}`,
                    description: config.localBusiness.description,
                    url: pageUrl,
                    telephone: config.localBusiness.telephone,
                    email: config.localBusiness.email,
                    address: {
                        '@type': 'PostalAddress',
                        streetAddress: config.localBusiness.streetAddress,
                        addressLocality: location?.name || config.localBusiness.addressLocality,
                        addressRegion: config.localBusiness.addressRegion,
                        postalCode: config.localBusiness.postalCode,
                        addressCountry: location?.countryCode || config.localBusiness.addressCountry,
                    },
                    geo: {
                        '@type': 'GeoCoordinates',
                        latitude: location?.latitude || config.localBusiness.latitude,
                        longitude: location?.longitude || config.localBusiness.longitude,
                    },
                    openingHoursSpecification: config.localBusiness.openingHours.map((oh) => ({
                        '@type': 'OpeningHoursSpecification',
                        dayOfWeek: oh.dayOfWeek,
                        opens: oh.opens,
                        closes: oh.closes,
                    })),
                    priceRange: config.localBusiness.priceRange,
                    image: doctor?.imageUrl || procedure?.imageUrl,
                    areaServed: {
                        '@type': 'Place',
                        name: location?.name,
                    },
                },

                // 2. Organization (Global - #organization)
                {
                    '@type': 'MedicalOrganization',
                    '@id': `${baseUrl}${config.entityIds.organization}`,
                    name: config.organization.name,
                    url: config.organization.url,
                    logo: config.organization.logo,
                    sameAs: config.organization.sameAs,
                },

                // 3. WebSite (Global - #website)
                {
                    '@type': 'WebSite',
                    '@id': `${baseUrl}${config.entityIds.website}`,
                    name: config.website.name,
                    url: config.website.url,
                    potentialAction: {
                        '@type': 'SearchAction',
                        target: config.website.searchUrl,
                        'query-input': 'required name=search_term_string',
                    },
                },

                // 4. Physician
                {
                    '@type': 'Physician',
                    '@id': `${pageUrl}${config.entityIds.physician}`,
                    name: doctor?.name,
                    jobTitle: doctor?.title,
                    description: doctor?.bio,
                    worksFor: {
                        '@id': `${pageUrl}${config.entityIds.business}`,
                    },
                },

                // 5. MedicalProcedure / Service
                {
                    '@type': 'MedicalProcedure',
                    '@id': `${pageUrl}${config.entityIds.procedure}`,
                    name: procedure?.name,
                    description: procedure?.description,
                    procedureType: procedure?.category,
                    performer: {
                        '@id': `${pageUrl}${config.entityIds.physician}`,
                    },
                    provider: {
                        '@id': `${pageUrl}${config.entityIds.business}`,
                    },
                },

                // 6. BreadcrumbList
                ...(config.breadcrumb.enabled ? [{
                    '@type': 'BreadcrumbList' as const,
                    '@id': `${pageUrl}${config.entityIds.breadcrumb}`,
                    itemListElement: [
                        {
                            '@type': 'ListItem',
                            position: 1,
                            name: 'Home',
                            item: baseUrl,
                        },
                        {
                            '@type': 'ListItem',
                            position: 2,
                            name: 'Locations',
                            item: `${baseUrl}/locations`,
                        },
                        {
                            '@type': 'ListItem',
                            position: 3,
                            name: location?.name,
                            item: `${baseUrl}/locations/${urlConfig.locationSlug}`,
                        },
                        {
                            '@type': 'ListItem',
                            position: 4,
                            name: `${doctor?.name} — ${procedure?.name}`,
                            item: pageUrl,
                        },
                    ],
                }] : []),

                // 7. FAQPage
                ...(config.faq.enabled && config.faq.items.length > 0 ? [{
                    '@type': 'FAQPage' as const,
                    '@id': `${pageUrl}${config.entityIds.faq}`,
                    mainEntity: config.faq.items.map((faq) => ({
                        '@type': 'Question',
                        name: faq.question,
                        acceptedAnswer: {
                            '@type': 'Answer',
                            text: faq.answer,
                        },
                    })),
                }] : []),

                // 8. AggregateRating + Reviews
                ...(config.reviews.enabled ? [{
                    '@type': 'AggregateRating' as const,
                    '@id': `${pageUrl}#aggregate-rating`,
                    itemReviewed: {
                        '@id': `${pageUrl}${config.entityIds.business}`,
                    },
                    ratingValue: config.reviews.ratingValue,
                    reviewCount: config.reviews.reviewCount,
                    bestRating: config.reviews.bestRating,
                    worstRating: config.reviews.worstRating,
                }] : []),
            ],
        };
    };

    const tabs: { id: SchemaTab; label: string; icon: typeof Code }[] = [
        { id: 'localbusiness', label: 'LocalBusiness', icon: Code },
        { id: 'organization', label: 'Organization', icon: Code },
        { id: 'service', label: 'Service', icon: Code },
        { id: 'url', label: 'URL & Slug', icon: Link2 },
        { id: 'preview', label: 'JSON-LD Preview', icon: Eye },
    ];

    const fullSchema = generateFullSchema();

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium text-[#2D202C] mb-2">
                    Schema Markup & URL Configuration
                </h3>
                <p className="text-sm text-[#8FA0B4]">
                    Configure structured data and SEO-friendly URL for this landing page.
                </p>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-[#E8E3E1]">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === tab.id
                                ? 'border-[#775262] text-[#775262]'
                                : 'border-transparent text-[#5A6A7E] hover:text-[#775262]'
                        }`}
                    >
                        <tab.icon className="w-4 h-4 inline mr-1.5" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="space-y-4">
                {activeTab === 'localbusiness' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Business Name
                                </label>
                                <input
                                    type="text"
                                    value={config.localBusiness.name}
                                    onChange={(e) =>
                                        onConfigChange({
                                            localBusiness: { ...config.localBusiness, name: e.target.value },
                                        })
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                    Telephone
                                </label>
                                <input
                                    type="text"
                                    value={config.localBusiness.telephone}
                                    onChange={(e) =>
                                        onConfigChange({
                                            localBusiness: { ...config.localBusiness, telephone: e.target.value },
                                        })
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                Description
                            </label>
                            <textarea
                                rows={3}
                                value={config.localBusiness.description}
                                onChange={(e) =>
                                    onConfigChange({
                                        localBusiness: { ...config.localBusiness, description: e.target.value },
                                    })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                            />
                        </div>
                    </div>
                )}

                {activeTab === 'organization' && (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                Organization Name
                            </label>
                            <input
                                type="text"
                                value={config.organization.name}
                                onChange={(e) =>
                                    onConfigChange({
                                        organization: { ...config.organization, name: e.target.value },
                                    })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                SameAs URLs (one per line)
                            </label>
                            <textarea
                                rows={4}
                                value={config.organization.sameAs.join('\n')}
                                onChange={(e) =>
                                    onConfigChange({
                                        organization: {
                                            ...config.organization,
                                            sameAs: e.target.value.split('\n').filter(Boolean),
                                        },
                                    })
                                }
                                className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#775262]/20"
                            />
                        </div>
                    </div>
                )}

                {activeTab === 'service' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-[#2D202C]">Enable FAQ Schema</span>
                            <button
                                onClick={() =>
                                    onConfigChange({
                                        faq: { ...config.faq, enabled: !config.faq.enabled },
                                    })
                                }
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                    config.faq.enabled ? 'bg-[#775262]' : 'bg-gray-200'
                                }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                        config.faq.enabled ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-[#2D202C]">Enable Reviews</span>
                            <button
                                onClick={() =>
                                    onConfigChange({
                                        reviews: { ...config.reviews, enabled: !config.reviews.enabled },
                                    })
                                }
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                    config.reviews.enabled ? 'bg-[#775262]' : 'bg-gray-200'
                                }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                        config.reviews.enabled ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>
                    </div>
                )}

                {activeTab === 'url' && (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                Location Slug
                            </label>
                            <input
                                type="text"
                                value={urlConfig.locationSlug}
                                readOnly
                                className="w-full px-3 py-2 rounded-lg border border-[#E8E3E1] bg-gray-50 text-sm text-gray-600"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-[#8FA0B4] mb-1">
                                Generated Page Slug
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={generatedSlug}
                                    readOnly
                                    className="flex-1 px-3 py-2 rounded-lg border border-[#E8E3E1] bg-gray-50 text-sm text-gray-600"
                                />
                                <button
                                    onClick={onRegenerateSlug}
                                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#5A6A7E] hover:bg-[#F0E8EF]/40"
                                >
                                    Regenerate
                                </button>
                            </div>
                        </div>
                        <div className="p-4 rounded-lg bg-[#F9F5F3] border border-[#E8E3E1]">
                            <p className="text-xs font-medium text-[#8FA0B4] mb-1">Full URL Preview</p>
                            <p className="text-sm text-[#775262] font-mono">
                                /locations/{urlConfig.locationSlug}/{generatedSlug}
                            </p>
                        </div>
                    </div>
                )}

                {activeTab === 'preview' && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-sm font-medium text-[#2D202C] flex items-center gap-2">
                                <FileJson className="w-4 h-4 text-[#775262]" />
                                Generated JSON-LD Schema
                            </h4>
                            <button
                                onClick={handleCopySchema}
                                className="text-sm text-[#775262] hover:underline inline-flex items-center gap-1"
                            >
                                {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                {copied ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                        <pre className="p-4 rounded-xl bg-[#1e1e1e] text-green-400 text-xs overflow-auto max-h-[300px] font-mono">
                            {JSON.stringify(fullSchema, null, 2)}
                        </pre>
                    </div>
                )}
            </div>
        </div>
    );
}

export default SchemaMarkupStep;
