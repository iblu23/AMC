/**
 * Unified Metadata Editor (Simplified Placeholder)
 * 
 * This is a placeholder component that will be expanded with full functionality.
 * Uses native HTML elements compatible with AMC's existing styling.
 * 
 * @component
 * @version 3.0.0
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import {
    Globe,
    MapPin,
    Code2,
    Languages,
    Settings,
    AlertCircle,
    CheckCircle,
    Sparkles,
    Save,
    RotateCcw,
} from 'lucide-react';

import { logger } from '@/lib/client-logger';

// Simple cn utility
function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

import type {
    UnifiedSeoOverride,
    SupportedLocale,
    PageReference,
    SeoValidationResult,
} from '@/features/seo/types/seoCommandCenter';

// ============================================================================
// Types
// ============================================================================

interface UnifiedMetadataEditorProps {
    page: PageReference;
    locale: SupportedLocale;
    initialData?: UnifiedSeoOverride;
    onSave: (data: UnifiedSeoOverride) => Promise<void>;
    onReset: () => void;
    canManage: boolean;
    availableLocales: SupportedLocale[];
    className?: string;
}

type MetadataTab = 'core' | 'social' | 'local' | 'schema' | 'hreflang' | 'settings';

// ============================================================================
// Constants
// ============================================================================

const META_ROBOTS_OPTIONS = [
    { value: 'index, follow', label: 'Index, Follow', description: 'Allow indexing and following links' },
    { value: 'index, nofollow', label: 'Index, No Follow', description: 'Allow indexing but don\'t follow links' },
    { value: 'noindex, follow', label: 'No Index, Follow', description: 'Don\'t index but follow links' },
    { value: 'noindex, nofollow', label: 'No Index, No Follow', description: 'Block indexing and following' },
] as const;

const TWITTER_CARD_TYPES = [
    { value: 'summary', label: 'Summary', description: 'Small square image' },
    { value: 'summary_large_image', label: 'Summary Large Image', description: 'Large rectangular image' },
    { value: 'app', label: 'App', description: 'Mobile app promotion' },
    { value: 'player', label: 'Player', description: 'Video/audio player' },
] as const;

// ============================================================================
// Component (Simplified Placeholder)
// ============================================================================

export default function UnifiedMetadataEditor({
    page,
    locale,
    onSave,
    onReset,
    canManage,
}: UnifiedMetadataEditorProps) {
    const [activeTab, setActiveTab] = useState<MetadataTab>('core');
    const [titleTag, setTitleTag] = useState('');
    const [metaDescription, setMetaDescription] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (!canManage) return;
        setSaving(true);
        try {
            // Placeholder - would construct full UnifiedSeoOverride here
            logger.info('Saving SEO data', { page: page.key, locale });
            await new Promise((resolve) => setTimeout(resolve, 500));
        } finally {
            setSaving(false);
        }
    };

    const tabs: { id: MetadataTab; label: string; icon: typeof Globe }[] = [
        { id: 'core', label: 'Core SEO', icon: Globe },
        { id: 'social', label: 'Social', icon: Globe },
        { id: 'local', label: 'Local', icon: MapPin },
        { id: 'schema', label: 'Schema', icon: Code2 },
        { id: 'hreflang', label: 'Hreflang', icon: Languages },
        { id: 'settings', label: 'Settings', icon: Settings },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E6EA]">
                <div>
                    <h2 className="text-xl font-semibold text-[#2D202C]">{page.label}</h2>
                    <p className="text-sm text-[#5A6A7E]">{page.path} • {locale.toUpperCase()}</p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 p-1 bg-[#F4F6F8] rounded-lg">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors',
                                activeTab === tab.id
                                    ? 'bg-white text-[#1D5394] shadow-sm'
                                    : 'text-[#5A6A7E] hover:text-[#1D1F26]'
                            )}
                        >
                            <Icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            <div className="space-y-4">
                {activeTab === 'core' && (
                    <div className="rounded-xl border border-[#E2E6EA] bg-white p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-[#2D202C]">Core SEO Metadata</h3>
                        
                        {/* Title Tag */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium text-[#1D1F26]">Title Tag</label>
                                <span className="text-xs text-[#5A6A7E]">{titleTag.length} / 30-60 chars</span>
                            </div>
                            <input
                                type="text"
                                value={titleTag}
                                onChange={(e) => setTitleTag(e.target.value)}
                                disabled={!canManage}
                                placeholder="Page title (appears in search results)"
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none disabled:opacity-50"
                            />
                        </div>

                        {/* Meta Description */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium text-[#1D1F26]">Meta Description</label>
                                <span className="text-xs text-[#5A6A7E]">{metaDescription.length} / 120-160 chars</span>
                            </div>
                            <textarea
                                value={metaDescription}
                                onChange={(e) => setMetaDescription(e.target.value)}
                                disabled={!canManage}
                                placeholder="Brief description of the page"
                                rows={3}
                                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none disabled:opacity-50 resize-y"
                            />
                        </div>

                        {/* Meta Robots */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-[#1D1F26]">Meta Robots</label>
                            <div className="grid grid-cols-2 gap-2">
                                {META_ROBOTS_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        onClick={() => logger.info('Selected robots option', { option })}
                                        disabled={!canManage}
                                        className={cn(
                                            'p-3 rounded-lg border text-left transition-all text-sm',
                                            'border-[#E2E6EA] hover:border-[#1D5394]/50 bg-white'
                                        )}
                                    >
                                        <div className="font-medium">{option.label}</div>
                                        <div className="text-xs text-[#5A6A7E]">{option.description}</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab !== 'core' && (
                    <div className="rounded-xl border border-[#E2E6EA] bg-white p-12 text-center">
                        <div className="text-[#5A6A7E]">
                            <Globe className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium">{tabs.find((t) => t.id === activeTab)?.label} Configuration</p>
                            <p className="text-sm">This tab will be implemented with full functionality.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#E2E6EA]">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onReset}
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D1F26] bg-white border border-[#E2E6EA] rounded-lg hover:bg-[#F4F6F8] transition-colors disabled:opacity-50"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Reset
                    </button>
                    <button
                        disabled={!canManage}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D1F26] bg-white border border-[#E2E6EA] rounded-lg hover:bg-[#F4F6F8] transition-colors disabled:opacity-50"
                    >
                        <Sparkles className="w-4 h-4" />
                        Generate with AI
                    </button>
                </div>
                <button
                    onClick={handleSave}
                    disabled={!canManage || saving}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D5394] rounded-lg hover:bg-[#174173] transition-colors disabled:opacity-50"
                >
                    {saving ? (
                        <>
                            <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4" />
                            Save Changes
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}

// Export types for compatibility
export type { MetadataTab };
