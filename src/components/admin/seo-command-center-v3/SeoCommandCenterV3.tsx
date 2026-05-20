/**
 * SEO Command Center v3 - Main Container
 * 
 * Comprehensive SEO management hub providing centralized control over:
 * - JSON-LD Schema Registry
 * - Hreflang Configuration
 * - Unified Metadata Overrides
 * - Page-level SEO Management
 * 
 * @component
 * @version 3.0.0
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import {
    Globe,
    Code2,
    Languages,
    Settings,
    BarChart3,
    Download,
    Upload,
    AlertCircle,
    CheckCircle,
    FileText,
} from 'lucide-react';

import { logger } from '@/lib/client-logger';

// Simple cn utility
function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

import {
    SEO_SUPPORTED_LOCALES,
    type PageReference,
    type SupportedLocale,
    type SeoCommandCenterStats,
    type SeoExportPackage,
    type UnifiedSeoOverride,
} from '@/features/seo/types/seoCommandCenter';

import PageSelectionEngine from './PageSelectionEngine';
import UnifiedMetadataEditor from './UnifiedMetadataEditor';
import SchemaRegistryPanel from './SchemaRegistryPanel';
import HreflangPanel from './HreflangPanel';
import PagesMetadataEditor from './PagesMetadataEditor';

// ============================================================================
// Types
// ============================================================================

type SeoTab = 'pages' | 'cms-pages' | 'schemas' | 'hreflang' | 'bulk' | 'analytics';

interface SeoCommandCenterV3Props {
    userRole?: string | null;
    className?: string;
}

// ============================================================================
// Component
// ============================================================================

export default function SeoCommandCenterV3({ userRole, className }: SeoCommandCenterV3Props) {
    // State
    const [activeTab, setActiveTab] = useState<SeoTab>('pages');
    const [locale, setLocale] = useState<SupportedLocale>('pl');
    const [selectedPage, setSelectedPage] = useState<PageReference | null>(null);
    const [_loading, setLoading] = useState(false);
    const [stats, setStats] = useState<SeoCommandCenterStats | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const canManage = userRole === 'superadmin' || userRole === 'admin';

    // Fetch stats on mount
    useEffect(() => {
        void fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const response = await fetch('/api/admin/seo-command-center-v3/stats');
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setStats(data.data);
                }
            }
        } catch (err) {
            logger.error('Failed to fetch SEO stats', { error: err });
        }
    };

    const handlePageSelect = useCallback((page: PageReference) => {
        setSelectedPage(page);
        // Fetch existing override for this page
        void fetchPageOverride(page.key, locale);
    }, [locale]);

    const fetchPageOverride = async (pageKey: string, pageLocale: SupportedLocale) => {
        setLoading(true);
        try {
            const response = await fetch(
                `/api/admin/seo-command-center-v3/overrides?pageKey=${pageKey}&locale=${pageLocale}`
            );
            if (response.ok) {
                const data = await response.json();
                // Override data will be used by the editor
                logger.info('Fetched page override', { pageKey, hasData: data.success });
            }
        } catch (err) {
            logger.error('Failed to fetch page override', { error: err });
        } finally {
            setLoading(false);
        }
    };

    const handleSaveOverride = async (data: UnifiedSeoOverride): Promise<void> => {
        const response = await fetch('/api/admin/seo-command-center-v3/overrides', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            const msg = response.status === 403 ? 'Superadmin access required to save metadata' : 'Failed to save override';
            setError(msg);
            throw new Error(msg);
        }

        const result = await response.json() as { success: boolean; error?: string };
        if (!result.success) {
            const msg = result.error || 'Failed to save';
            setError(msg);
            throw new Error(msg);
        }

        setSuccess('SEO override saved successfully');
        setTimeout(() => setSuccess(null), 3000);
        void fetchStats();
    };

    const handleExport = async () => {
        try {
            const response = await fetch('/api/admin/seo-command-center-v3/export');
            if (response.ok) {
                const data: SeoExportPackage = await response.json();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `seo-config-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setSuccess('Configuration exported');
                setTimeout(() => setSuccess(null), 3000);
            }
        } catch (err) {
            logger.error('Failed to export', { error: err });
            setError('Export failed');
        }
    };

    const handleImport = async (file: File) => {
        try {
            const text = await file.text();
            const data = JSON.parse(text) as SeoExportPackage;
            
            const response = await fetch('/api/admin/seo-command-center-v3/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    setSuccess(`Imported ${result.importedSchemas} schemas, ${result.importedHreflang} hreflang configs`);
                    void fetchStats();
                } else {
                    setError(result.error || 'Import failed');
                }
            }
        } catch (err) {
            logger.error('Failed to import', { error: err });
            setError('Invalid import file');
        }
    };

    // Tab configuration
    const tabs = [
        { id: 'pages' as SeoTab, label: 'Page Overrides', icon: Globe },
        { id: 'cms-pages' as SeoTab, label: 'CMS Pages', icon: FileText },
        { id: 'schemas' as SeoTab, label: 'Schema Registry', icon: Code2 },
        { id: 'hreflang' as SeoTab, label: 'Hreflang', icon: Languages },
        { id: 'bulk' as SeoTab, label: 'Bulk Actions', icon: Settings },
        { id: 'analytics' as SeoTab, label: 'Analytics', icon: BarChart3 },
    ];

    return (
        <div className={cn('flex flex-col h-full bg-background', className)}>
            {/* Header */}
            <div className="border-b bg-card px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">SEO Command Center</h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Unified management for schemas, hreflang, and metadata across all pages
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Stats badges */}
                        {stats && (
                            <div className="flex items-center gap-2">
                                <div className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm font-medium">
                                    {stats.averageSeoScore}/100 Score
                                </div>
                                {stats.criticalIssuesCount > 0 && (
                                    <div className="px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-sm font-medium">
                                        {stats.criticalIssuesCount} Critical
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Locale selector */}
                        <div className="flex items-center border rounded-lg overflow-hidden">
                            {SEO_SUPPORTED_LOCALES.map((l) => (
                                <button
                                    key={l}
                                    onClick={() => setLocale(l)}
                                    className={cn(
                                        'px-3 py-1.5 text-sm font-medium uppercase transition-colors',
                                        locale === l
                                            ? 'bg-primary text-primary-foreground'
                                            : 'hover:bg-muted'
                                    )}
                                >
                                    {l}
                                </button>
                            ))}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleExport}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium border rounded-lg hover:bg-muted transition-colors"
                                title="Export configuration"
                            >
                                <Download className="w-4 h-4" />
                                Export
                            </button>
                            <label className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium border rounded-lg hover:bg-muted transition-colors cursor-pointer">
                                <Upload className="w-4 h-4" />
                                Import
                                <input
                                    type="file"
                                    accept="application/json"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) void handleImport(file);
                                        e.target.value = '';
                                    }}
                                />
                            </label>
                        </div>
                    </div>
                </div>

                {/* Status messages */}
                {error && (
                    <div className="mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-2 text-destructive text-sm">
                        <AlertCircle className="w-4 h-4" />
                        {error}
                        <button onClick={() => setError(null)} className="ml-auto">&times;</button>
                    </div>
                )}
                {success && (
                    <div className="mt-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-2 text-green-700 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        {success}
                        <button onClick={() => setSuccess(null)} className="ml-auto">&times;</button>
                    </div>
                )}
            </div>

            {/* Tab navigation */}
            <div className="border-b bg-muted/30">
                <div className="flex px-6">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={cn(
                                    'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                                    activeTab === tab.id
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                )}
                            >
                                <Icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Main content */}
            <div className="flex-1 overflow-hidden">
                {activeTab === 'pages' && (
                    <div className="flex h-full">
                        {/* Page selection sidebar */}
                        <div className="w-80 border-r bg-muted/20 overflow-hidden flex flex-col">
                            <div className="p-4 border-b">
                                <h2 className="font-semibold">Select Page</h2>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Choose a page to edit SEO metadata
                                </p>
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <PageSelectionEngine
                                    onSelect={handlePageSelect}
                                    selectedPageKey={selectedPage?.key}
                                    locale={locale}
                                    canManage={canManage}
                                />
                            </div>
                        </div>

                        {/* Editor area */}
                        <div className="flex-1 overflow-auto p-6">
                            {selectedPage ? (
                                <UnifiedMetadataEditor
                                    page={selectedPage}
                                    locale={locale}
                                    onSave={handleSaveOverride}
                                    onReset={() => void fetchPageOverride(selectedPage.key, locale)}
                                    canManage={canManage}
                                    availableLocales={Array.from(SEO_SUPPORTED_LOCALES)}
                                />
                            ) : (
                                <div className="h-full flex items-center justify-center text-muted-foreground">
                                    <div className="text-center">
                                        <Globe className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                        <p className="text-lg font-medium">Select a page to edit</p>
                                        <p className="text-sm">Choose from the sidebar to manage SEO metadata</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'schemas' && (
                    <div className="p-6 overflow-auto h-full">
                        <SchemaRegistryPanel
                            locale={locale}
                            canManage={canManage}
                            pageKey={selectedPage?.key}
                        />
                    </div>
                )}

                {activeTab === 'hreflang' && (
                    <div className="p-6 overflow-auto h-full">
                        <HreflangPanel locale={locale} canManage={canManage} />
                    </div>
                )}

                {activeTab === 'bulk' && (
                    <div className="p-6">
                        <div className="text-center py-12 text-muted-foreground">
                            <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium">Bulk Actions</p>
                            <p className="text-sm">Perform operations on multiple pages</p>
                        </div>
                    </div>
                )}

                {activeTab === 'analytics' && (
                    <div className="p-6">
                        <div className="text-center py-12 text-muted-foreground">
                            <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium">SEO Analytics</p>
                            <p className="text-sm">View performance metrics and insights</p>
                        </div>
                    </div>
                )}

                {activeTab === 'cms-pages' && (
                    <div className="p-6 overflow-auto h-full">
                        <PagesMetadataEditor userRole={userRole} />
                    </div>
                )}
            </div>
        </div>
    );
}
