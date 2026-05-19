import { useCallback, useMemo, useState, useEffect, type ReactNode } from 'react';
import {
    Globe,
    Gauge,
    FileText,
    Settings2,
    ShieldAlert,
    Map as MapIcon,
    Search as SearchIcon,
    Link2,
    Braces,
    Sparkles,
    Download,
    Upload,
    Lock,
    Rocket,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type {
    GlobalSeoConfigResponse,
    RobotsTxtConfigResponse,
    SeoCommandCenterOverview,
    SitemapSummaryResponse,
} from '@/services/adminApi/modules/seo';

import OverviewPanel from './panels/OverviewPanel';
import BasicOnPagePanel from './panels/BasicOnPagePanel';
import TechnicalSeoPanel from './panels/TechnicalSeoPanel';
import MobileUxPanel from './panels/MobileUxPanel';
import ContentSeoPanel from './panels/ContentSeoPanel';
import IndexingPanel from './panels/IndexingPanel';
import OffPagePanel from './panels/OffPagePanel';
import AdvancedPanel from './panels/AdvancedPanel';
import SitemapPanel from './panels/SitemapPanel';
import GlobalsPanel from './panels/GlobalsPanel';
import BulkActionsPanel from './panels/BulkActionsPanel';
import LinkHealthPanel from './panels/LinkHealthPanel';
import SeoCommandCenterV3 from '../seo-command-center-v3/SeoCommandCenterV3';

export interface SeoCommandCenterProps {
    userRole?: string | null;
}

type PanelId =
    | 'overview'
    | 'basic-on-page'
    | 'technical'
    | 'mobile-ux'
    | 'content'
    | 'indexing'
    | 'off-page'
    | 'advanced'
    | 'sitemap'
    | 'globals'
    | 'bulk'
    | 'link-health'
    | 'command-center-v3';

interface PanelDefinition {
    id: PanelId;
    label: string;
    description: string;
    icon: typeof Globe;
}

const PANELS: readonly PanelDefinition[] = [
    {
        id: 'overview',
        label: 'Overview',
        description: 'Site-wide SEO health at a glance.',
        icon: Gauge,
    },
    {
        id: 'basic-on-page',
        label: 'Basic On-Page',
        description: 'Per-page titles, descriptions, URL and H1 overrides.',
        icon: FileText,
    },
    {
        id: 'technical',
        label: 'Technical SEO',
        description: 'Robots.txt, canonical, HTTP status, hreflang, PSI, schema, redirects, SSL.',
        icon: Settings2,
    },
    {
        id: 'mobile-ux',
        label: 'Mobile & UX',
        description: 'Mobile-first indexing readiness and Core Web Vitals.',
        icon: Gauge,
    },
    {
        id: 'content',
        label: 'Content SEO',
        description: 'Keyword map, internal linking and image alts.',
        icon: SearchIcon,
    },
    {
        id: 'indexing',
        label: 'Indexing & Visibility',
        description: 'Meta robots, noindex rules and canonical overrides.',
        icon: ShieldAlert,
    },
    {
        id: 'off-page',
        label: 'Off-Page',
        description: 'Backlinks, brand mentions and social signals.',
        icon: Link2,
    },
    {
        id: 'advanced',
        label: 'Advanced',
        description: 'Schema markup, OpenGraph, Twitter and breadcrumbs.',
        icon: Braces,
    },
    {
        id: 'sitemap',
        label: 'Sitemap',
        description: 'Sitemap segments, lastmod strategy, priorities.',
        icon: MapIcon,
    },
    {
        id: 'globals',
        label: 'Globals',
        description: 'Global defaults (OG image, verification tokens, title template).',
        icon: Globe,
    },
    {
        id: 'bulk',
        label: 'Bulk Actions',
        description: 'Find & replace, bulk noindex, cache revalidation.',
        icon: Sparkles,
    },
    {
        id: 'link-health',
        label: 'Link Health',
        description: '404/soft-404 monitor, broken internal links and orphan pages.',
        icon: Link2,
    },
    {
        id: 'command-center-v3',
        label: 'Command Center v3',
        description: 'Next-gen unified schema registry, hreflang management, and metadata overrides.',
        icon: Rocket,
    },
];

const VALID_PANEL_IDS = new Set(PANELS.map((p) => p.id));

function parsePanelFromHash(hash: string): PanelId {
    const normalized = hash.replace(/^#/, '');
    const parts = normalized.split('/');
    if (parts[0] === 'seo-command-center' && parts[1] && VALID_PANEL_IDS.has(parts[1] as PanelId)) {
        return parts[1] as PanelId;
    }
    return 'overview';
}

function setPanelHash(panel: PanelId) {
    if (typeof window === 'undefined') return;
    const next = panel === 'overview' ? '#seo-command-center' : `#seo-command-center/${panel}`;
    if (window.location.hash !== next) {
        window.history.replaceState(null, '', next);
    }
}

/**
 * Main container for the SEO Command Center hub. Contains a persistent
 * left-nav rail, sticky header with quick status + import/export, and a
 * right pane that swaps between the 11 panels.
 *
 * Access control:
 *   - Read: any authenticated admin (regular admins see a locked variant
 *     with edit actions disabled).
 *   - Write: superadmin only (enforced server-side on every PUT/POST).
 */
export default function SeoCommandCenter({ userRole = null }: SeoCommandCenterProps) {
    const canManage = userRole === 'superadmin';

    const [activePanel, setActivePanel] = useState<PanelId>(() =>
        typeof window !== 'undefined' ? parsePanelFromHash(window.location.hash) : 'overview'
    );
    const [locale, setLocale] = useState<'pl' | 'en' | 'de'>('pl');

    const [overview, setOverview] = useState<SeoCommandCenterOverview | null>(null);
    const [globals, setGlobals] = useState<GlobalSeoConfigResponse | null>(null);
    const [robots, setRobots] = useState<RobotsTxtConfigResponse | null>(null);
    const [sitemap, setSitemap] = useState<SitemapSummaryResponse | null>(null);

    const [loading, setLoading] = useState(true);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onHashChange = () => setActivePanel(parsePanelFromHash(window.location.hash));
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    useEffect(() => {
        setPanelHash(activePanel);
    }, [activePanel]);

    const refreshAll = useCallback(async () => {
        setLoading(true);
        setErrorMessage(null);
        try {
            const [o, g, r, s] = await Promise.all([
                adminApi.getSeoCommandCenterOverview(),
                adminApi.getGlobalSeoConfig(),
                adminApi.getRobotsTxtConfig(),
                adminApi.getSitemapSummary(),
            ]);
            if (o.success && o.data) setOverview(o.data);
            if (g.success && g.data) setGlobals(g.data);
            if (r.success && r.data) setRobots(r.data);
            if (s.success && s.data) setSitemap(s.data);
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : 'Failed to load SEO command-center data'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshAll();
    }, [refreshAll]);

    const handleExport = useCallback(() => {
        if (!globals || !robots || !sitemap) return;
        const payload = {
            exportedAt: new Date().toISOString(),
            globals: globals.config,
            robots: robots.config,
            sitemap: sitemap.config,
            overview: overview?.summary ?? null,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `seo-command-center-export-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setStatusMessage('Configuration exported');
    }, [globals, robots, sitemap, overview]);

    const handleImport = useCallback(
        async (file: File) => {
            if (!canManage) return;
            try {
                const text = await file.text();
                const parsed = JSON.parse(text);
                if (parsed?.globals) {
                    await adminApi.updateGlobalSeoConfig(parsed.globals);
                }
                if (parsed?.robots) {
                    await adminApi.updateRobotsTxtConfig(parsed.robots);
                }
                if (parsed?.sitemap) {
                    await adminApi.updateSitemapConfig(parsed.sitemap);
                }
                setStatusMessage('Configuration imported successfully');
                await refreshAll();
            } catch (err) {
                setErrorMessage(err instanceof Error ? err.message : 'Import failed');
            }
        },
        [canManage, refreshAll]
    );

    const averageScore = overview?.summary.averageScore ?? 0;
    const scoreTone =
        averageScore >= 80
            ? 'bg-[#E8F3E8] text-[#2A7D2A]'
            : averageScore >= 60
              ? 'bg-[#FFF4E0] text-[#B66E00]'
              : 'bg-[#FDECEC] text-[#A91F1F]';

    const activeDefinition = useMemo(
        () => PANELS.find((p) => p.id === activePanel) ?? PANELS[0],
        [activePanel]
    );

    const panelNode: ReactNode = useMemo(() => {
        const commonProps = {
            canManage,
            locale,
            overview,
            globals,
            robots,
            sitemap,
            refreshAll,
            setStatusMessage,
            setErrorMessage,
        };
        switch (activePanel) {
            case 'overview':
                return <OverviewPanel {...commonProps} />;
            case 'basic-on-page':
                return <BasicOnPagePanel {...commonProps} />;
            case 'technical':
                return <TechnicalSeoPanel {...commonProps} />;
            case 'mobile-ux':
                return <MobileUxPanel {...commonProps} />;
            case 'content':
                return <ContentSeoPanel {...commonProps} />;
            case 'indexing':
                return <IndexingPanel {...commonProps} />;
            case 'off-page':
                return <OffPagePanel {...commonProps} />;
            case 'advanced':
                return <AdvancedPanel {...commonProps} />;
            case 'sitemap':
                return <SitemapPanel {...commonProps} />;
            case 'globals':
                return <GlobalsPanel {...commonProps} />;
            case 'bulk':
                return <BulkActionsPanel {...commonProps} />;
            case 'link-health':
                return <LinkHealthPanel {...commonProps} />;
            case 'command-center-v3':
                return <SeoCommandCenterV3 userRole={userRole} />;
            default:
                return null;
        }
    }, [
        activePanel,
        canManage,
        locale,
        overview,
        globals,
        robots,
        sitemap,
        refreshAll,
    ]);

    return (
        <div className="space-y-6 text-[#1D1F26]">
            <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E6EA] bg-white p-5 shadow-[0_2px_12px_rgba(45,32,44,0.06)] lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#1D5394] text-white">
                        <Globe className="h-5 w-5" aria-hidden />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold tracking-tight text-[#2D202C]">
                            SEO Command Center
                        </h2>
                        <p className="mt-1 text-sm text-[#5A6A7E]">
                            Single source of truth for titles, meta descriptions, robots.txt,
                            sitemaps, schema markup and global defaults across the entire site.
                        </p>
                        <p className="mt-1 text-xs text-[#8FA0B4]">
                            {activeDefinition.label} — {activeDefinition.description}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <div className={`rounded-full px-3 py-1 text-xs font-semibold ${scoreTone}`}>
                        Health score: {loading ? '…' : `${averageScore}/100`}
                    </div>

                    <div
                        className="flex items-center gap-1 rounded-full border border-[#E2E6EA] bg-white p-1"
                        role="group"
                        aria-label="Editor locale"
                    >
                        {(['pl', 'en', 'de'] as const).map((l) => (
                            <button
                                key={l}
                                type="button"
                                onClick={() => setLocale(l)}
                                aria-pressed={locale === l}
                                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase transition ${
                                    locale === l
                                        ? 'bg-[#1D5394] text-white'
                                        : 'text-[#5A6A7E] hover:bg-[#F4F6F8]'
                                }`}
                            >
                                {l}
                            </button>
                        ))}
                    </div>

                    {!canManage ? (
                        <span
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E6EA] bg-[#F4F6F8] px-3 py-1 text-xs text-[#5A6A7E]"
                            title="Superadmin access required to edit"
                        >
                            <Lock className="h-3.5 w-3.5" aria-hidden /> Read-only
                        </span>
                    ) : null}

                    <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm text-[#1D1F26] transition hover:bg-[#F4F6F8] disabled:opacity-50"
                        disabled={loading}
                    >
                        <Download className="h-4 w-4" aria-hidden /> Export
                    </button>

                    <label
                        className={`inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] px-3 py-1.5 text-sm text-[#1D1F26] transition ${
                            canManage
                                ? 'cursor-pointer bg-white hover:bg-[#F4F6F8]'
                                : 'bg-[#F4F6F8] opacity-60'
                        }`}
                    >
                        <Upload className="h-4 w-4" aria-hidden /> Import
                        <input
                            type="file"
                            accept="application/json"
                            className="sr-only"
                            disabled={!canManage}
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleImport(file);
                                e.target.value = '';
                            }}
                        />
                    </label>
                </div>
            </div>

            {statusMessage ? (
                <div
                    role="status"
                    className="rounded-lg border border-[#C6E2C6] bg-[#E8F3E8] px-4 py-2 text-sm text-[#1D5A1D]"
                >
                    {statusMessage}
                </div>
            ) : null}
            {errorMessage ? (
                <div
                    role="alert"
                    className="rounded-lg border border-[#F0C2C2] bg-[#FDECEC] px-4 py-2 text-sm text-[#7A1515]"
                >
                    {errorMessage}
                </div>
            ) : null}

            <div className="flex flex-col gap-6 lg:flex-row">
                <nav
                    aria-label="SEO Command Center sections"
                    className="flex-shrink-0 space-y-1 lg:w-64 xl:w-72"
                >
                    {PANELS.map((p) => {
                        const Icon = p.icon;
                        const active = p.id === activePanel;
                        return (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => setActivePanel(p.id)}
                                aria-current={active ? 'page' : undefined}
                                className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left text-sm transition ${
                                    active
                                        ? 'border-transparent bg-[#1D5394] text-white shadow-sm'
                                        : 'border-[#E2E6EA] bg-white text-[#1D1F26] hover:border-[#CBD2D9] hover:bg-[#F4F6F8]'
                                }`}
                            >
                                <Icon
                                    className={`mt-0.5 h-4 w-4 flex-shrink-0 ${
                                        active ? 'text-white' : 'text-[#1D5394]'
                                    }`}
                                    aria-hidden
                                />
                                <span className="flex-1 min-w-0">
                                    <span className="block font-medium">{p.label}</span>
                                    <span
                                        className={`mt-0.5 block text-xs leading-snug ${
                                            active ? 'text-white/80' : 'text-[#5A6A7E]'
                                        }`}
                                    >
                                        {p.description}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </nav>

                <section className="min-w-0 flex-1" aria-live="polite">
                    <div className="rounded-2xl border border-[#E2E6EA] bg-white shadow-[0_2px_12px_rgba(45,32,44,0.06)]">
                        <div className="flex items-center gap-3 border-b border-[#E2E6EA] px-6 py-4">
                            <activeDefinition.icon
                                className="h-5 w-5 flex-shrink-0 text-[#1D5394]"
                                aria-hidden
                            />
                            <h3 className="text-base font-semibold text-[#1D1F26]">
                                {activeDefinition.label}
                            </h3>
                        </div>
                        <div className="p-6">
                            {loading ? (
                                <div className="flex flex-col items-center justify-center py-12 text-[#5A6A7E]">
                                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                                    <p className="mt-3 text-sm">Loading SEO configuration…</p>
                                </div>
                            ) : (
                                panelNode
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
