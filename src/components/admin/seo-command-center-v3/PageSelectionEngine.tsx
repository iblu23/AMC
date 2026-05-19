/**
 * Page Selection Engine
 * 
 * Dynamic page selection component for the SEO Command Center v3.
 * Fetches real CMS hierarchy from DB + static marketing pages.
 * 
 * @component
 * @version 3.0.0
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import {
    Search,
    Home,
    User,
    Stethoscope,
    Newspaper,
    MapPin,
    Globe,
    Building2,
    FileText,
    Shield,
    Check,
    X,
    LayoutGrid,
    ChevronDown,
    ChevronRight,
} from 'lucide-react';

function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

import type {
    PageReference,
    PageType,
    SupportedLocale,
} from '@/features/seo/types/seoCommandCenter';

interface PageSelectionEngineProps {
    onSelect: (page: PageReference) => void;
    selectedPageKey?: string;
    locale: SupportedLocale;
    showHierarchy?: boolean;
    pageTypes?: PageType[];
    className?: string;
    canManage?: boolean;
}

const PAGE_TYPE_CONFIG: Record<PageType, { label: string; icon: typeof Home; color: string }> = {
    marketing: { label: 'Marketing Pages', icon: Home, color: 'bg-[#1D5394]' },
    procedure: { label: 'Procedures', icon: Stethoscope, color: 'bg-emerald-500' },
    staff: { label: 'Staff/Doctors', icon: User, color: 'bg-violet-500' },
    news: { label: 'News/Blog', icon: Newspaper, color: 'bg-amber-500' },
    patient_content: { label: 'Patient Content', icon: FileText, color: 'bg-rose-500' },
    service: { label: 'Services', icon: Building2, color: 'bg-cyan-500' },
    location: { label: 'Locations', icon: MapPin, color: 'bg-orange-500' },
    landing: { label: 'Landing Pages', icon: LayoutGrid, color: 'bg-pink-500' },
    country_market: { label: 'Country Markets', icon: Globe, color: 'bg-indigo-500' },
    admin: { label: 'Admin Pages', icon: Shield, color: 'bg-slate-500' },
};

const STATIC_MARKETING_PAGES: PageReference[] = [
    { key: 'home', type: 'marketing', label: 'Homepage', path: '/', hasDynamicRoutes: false },
    { key: 'kontakt', type: 'marketing', label: 'Kontakt', path: '/kontakt', hasDynamicRoutes: false },
    { key: 'galeria', type: 'marketing', label: 'Galeria', path: '/galeria', hasDynamicRoutes: false },
    { key: 'nasze-centrum', type: 'marketing', label: 'Nasze Centrum', path: '/nasze-centrum', hasDynamicRoutes: false },
    { key: 'cennik', type: 'marketing', label: 'Cennik', path: '/cennik', hasDynamicRoutes: false },
    { key: 'konsultacja', type: 'marketing', label: 'Konsultacja', path: '/konsultacja', hasDynamicRoutes: false },
    { key: 'dla-pacjentow', type: 'patient_content', label: 'Dla Pacjentów', path: '/dla-pacjentow', hasDynamicRoutes: false },
    { key: 'zabiegi', type: 'procedure', label: 'Zabiegi (lista)', path: '/zabiegi', hasDynamicRoutes: true },
    { key: 'zespol', type: 'staff', label: 'Zespół (lista)', path: '/zespol', hasDynamicRoutes: true },
    { key: 'aktualnosci', type: 'news', label: 'Aktualności (lista)', path: '/aktualnosci', hasDynamicRoutes: true },
    { key: 'booking', type: 'marketing', label: 'Rezerwacja', path: '/rezerwacja', hasDynamicRoutes: false },
    { key: 'medical-travel', type: 'landing', label: 'Medical Travel', path: '/medical-travel', hasDynamicRoutes: false },
    { key: 'international-plastic-surgery-poland', type: 'country_market', label: 'International (Poland)', path: '/international-plastic-surgery-poland', hasDynamicRoutes: false },
    { key: 'plastic-surgery-germany-patients', type: 'country_market', label: 'Germany Patients', path: '/plastic-surgery-germany-patients', hasDynamicRoutes: false },
    { key: 'plastic-surgery-uk-patients', type: 'country_market', label: 'UK Patients', path: '/plastic-surgery-uk-patients', hasDynamicRoutes: false },
    { key: 'plastic-surgery-usa-patients', type: 'country_market', label: 'USA Patients', path: '/plastic-surgery-usa-patients', hasDynamicRoutes: false },
    { key: 'polityka-prywatnosci', type: 'marketing', label: 'Polityka Prywatności', path: '/polityka-prywatnosci', hasDynamicRoutes: false },
    { key: 'regulamin', type: 'marketing', label: 'Regulamin', path: '/regulamin', hasDynamicRoutes: false },
    { key: 'polityka-cookies', type: 'marketing', label: 'Polityka Cookies', path: '/polityka-cookies', hasDynamicRoutes: false },
];

export default function PageSelectionEngine({
    onSelect,
    selectedPageKey,
    locale,
    className,
}: PageSelectionEngineProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [dynamicPages, setDynamicPages] = useState<PageReference[]>([]);
    const [expandedGroups, setExpandedGroups] = useState<Set<PageType>>(new Set(['marketing']));

    useEffect(() => {
        void fetchHierarchy();
    }, [locale]);

    const fetchHierarchy = async () => {
        setLoading(true);
        try {
            const response = await fetch(`/api/admin/seo-command-center-v3/pages/hierarchy?locale=${locale}`);
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.data) {
                    const h = data.data;
                    const pages: PageReference[] = [
                        ...(h.procedures ?? []).map((p: PageReference) => ({ ...p, type: 'procedure' as PageType })),
                        ...(h.staff ?? []).map((p: PageReference) => ({ ...p, type: 'staff' as PageType })),
                        ...(h.news ?? []).map((p: PageReference) => ({ ...p, type: 'news' as PageType })),
                        ...(h.locations ?? []).map((p: PageReference) => ({ ...p, type: 'location' as PageType })),
                        ...(h.countryMarkets ?? []).map((p: PageReference) => ({ ...p, type: 'country_market' as PageType })),
                    ];
                    setDynamicPages(pages);
                }
            }
        } catch {
            // Fallback to static only
        } finally {
            setLoading(false);
        }
    };

    const allPages = useMemo(() => [
        ...STATIC_MARKETING_PAGES,
        ...dynamicPages,
    ], [dynamicPages]);

    const filteredPages = useMemo(() => {
        if (!searchQuery) return allPages;
        const q = searchQuery.toLowerCase();
        return allPages.filter(
            (page) =>
                page.label.toLowerCase().includes(q) ||
                page.key.toLowerCase().includes(q) ||
                page.path.toLowerCase().includes(q)
        );
    }, [allPages, searchQuery]);

    const groupedPages = useMemo(() => {
        const groups = new Map<PageType, PageReference[]>();
        for (const page of filteredPages) {
            const type = page.type as PageType;
            const list = groups.get(type) ?? [];
            list.push(page);
            groups.set(type, list);
        }
        return groups;
    }, [filteredPages]);

    const toggleGroup = (type: PageType) => {
        setExpandedGroups((prev) => {
            const next = new Set(prev);
            if (next.has(type)) next.delete(type);
            else next.add(type);
            return next;
        });
    };

    if (loading) {
        return (
            <div className={cn('space-y-3 p-4', className)}>
                <div className="h-10 bg-[#E2E6EA] rounded-lg animate-pulse" />
                {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-12 bg-[#E2E6EA] rounded-lg animate-pulse" />
                ))}
            </div>
        );
    }

    return (
        <div className={cn('flex flex-col h-full p-4', className)}>
            <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A6A7E]" />
                <input
                    type="text"
                    placeholder="Search pages..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
                />
                {searchQuery && (
                    <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                        <X className="w-4 h-4 text-[#5A6A7E] hover:text-[#1D1F26]" />
                    </button>
                )}
            </div>

            <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs text-[#5A6A7E]">
                    {filteredPages.length} pages
                </span>
            </div>

            <div className="flex-1 overflow-auto -mx-2 px-2">
                <div className="space-y-1 pb-4">
                    {filteredPages.length === 0 ? (
                        <div className="text-center py-8 text-[#5A6A7E]">
                            <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No pages found</p>
                        </div>
                    ) : searchQuery ? (
                        filteredPages.map((page) => (
                            <PageItem
                                key={page.key}
                                page={page}
                                isSelected={selectedPageKey === page.key}
                                onSelect={onSelect}
                            />
                        ))
                    ) : (
                        Array.from(groupedPages.entries()).map(([type, pages]) => {
                            const config = PAGE_TYPE_CONFIG[type];
                            const isExpanded = expandedGroups.has(type);
                            const Icon = config.icon;
                            return (
                                <div key={type}>
                                    <button
                                        onClick={() => toggleGroup(type)}
                                        className="w-full flex items-center gap-2 px-2 py-2 text-left text-xs font-semibold text-[#5A6A7E] uppercase tracking-wider hover:text-[#1D1F26] transition-colors"
                                    >
                                        {isExpanded
                                            ? <ChevronDown className="w-3.5 h-3.5" />
                                            : <ChevronRight className="w-3.5 h-3.5" />}
                                        <Icon className="w-3.5 h-3.5" />
                                        <span>{config.label}</span>
                                        <span className="ml-auto text-[10px] font-normal bg-[#F4F6F8] px-1.5 py-0.5 rounded">
                                            {pages.length}
                                        </span>
                                    </button>
                                    {isExpanded && (
                                        <div className="ml-2 space-y-0.5">
                                            {pages.map((page) => (
                                                <PageItem
                                                    key={page.key}
                                                    page={page}
                                                    isSelected={selectedPageKey === page.key}
                                                    onSelect={onSelect}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {selectedPageKey && (
                <div className="mt-3 p-3 bg-[#1D5394]/5 rounded-lg border border-[#1D5394]/10">
                    <div className="text-xs text-[#5A6A7E] mb-0.5">Selected</div>
                    <div className="font-medium text-sm text-[#1D1F26] truncate">
                        {allPages.find((p) => p.key === selectedPageKey)?.label ?? selectedPageKey}
                    </div>
                </div>
            )}
        </div>
    );
}

function PageItem({
    page,
    isSelected,
    onSelect,
}: {
    page: PageReference;
    isSelected: boolean;
    onSelect: (page: PageReference) => void;
}) {
    const config = PAGE_TYPE_CONFIG[page.type as PageType] ?? PAGE_TYPE_CONFIG.marketing;
    const Icon = config.icon;

    return (
        <button
            onClick={() => onSelect(page)}
            className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all',
                'hover:bg-[#F4F6F8] focus:outline-none focus:ring-2 focus:ring-[#1D5394]/20',
                isSelected && 'bg-[#1D5394]/10 ring-1 ring-[#1D5394]/20'
            )}
        >
            <div className={cn(
                'flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-white',
                config.color
            )}>
                <Icon className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                    <span className={cn(
                        'font-medium text-sm truncate',
                        isSelected ? 'text-[#1D5394]' : 'text-[#1D1F26]'
                    )}>
                        {page.label}
                    </span>
                    {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#1D5394] flex-shrink-0" />
                    )}
                </div>
                <div className="text-[11px] text-[#5A6A7E] truncate">
                    {page.path}
                </div>
            </div>
        </button>
    );
}

export { PAGE_TYPE_CONFIG };
