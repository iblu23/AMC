/**
 * Page Selection Engine (Simplified Placeholder)
 * 
 * Dynamic page selection component for the SEO Command Center v3.
 * Uses native HTML elements compatible with AMC styling.
 * 
 * @component
 * @version 3.0.0
 */

'use client';

import { useState, useCallback } from 'react';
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
    Filter,
    X,
    LayoutGrid,
} from 'lucide-react';

import { logger } from '@/lib/client-logger';

// Simple cn utility
function cn(...classes: (string | boolean | undefined | null)[]) {
    return classes.filter(Boolean).join(' ');
}

import type {
    PageReference,
    PageType,
    SupportedLocale,
} from '@/features/seo/types/seoCommandCenter';

// ============================================================================
// Types
// ============================================================================

interface PageSelectionEngineProps {
    onSelect: (page: PageReference) => void;
    selectedPageKey?: string;
    locale: SupportedLocale;
    showHierarchy?: boolean;
    pageTypes?: PageType[];
    className?: string;
    canManage?: boolean;
}

// ============================================================================
// Page Type Configuration
// ============================================================================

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

// Simple static pages for demonstration
const STATIC_PAGES: PageReference[] = [
    { key: 'home', type: 'marketing', label: 'Homepage', path: '/', hasDynamicRoutes: false },
    { key: 'kontakt', type: 'marketing', label: 'Contact', path: '/kontakt', hasDynamicRoutes: false },
    { key: 'galeria', type: 'marketing', label: 'Gallery', path: '/galeria', hasDynamicRoutes: false },
    { key: 'nasze-centrum', type: 'marketing', label: 'Our Center', path: '/nasze-centrum', hasDynamicRoutes: false },
    { key: 'cennik', type: 'marketing', label: 'Price List', path: '/cennik', hasDynamicRoutes: false },
    { key: 'konsultacja', type: 'marketing', label: 'Consultation', path: '/konsultacja', hasDynamicRoutes: false },
    { key: 'zabiegi', type: 'procedure', label: 'Procedures List', path: '/zabiegi', hasDynamicRoutes: true },
    { key: 'zespol', type: 'staff', label: 'Team List', path: '/zespol', hasDynamicRoutes: true },
    { key: 'aktualnosci', type: 'news', label: 'News List', path: '/aktualnosci', hasDynamicRoutes: true },
];

// ============================================================================
// Component
// ============================================================================

export default function PageSelectionEngine({
    onSelect,
    selectedPageKey,
    locale,
    className,
}: PageSelectionEngineProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [loading] = useState(false);

    const filteredPages = STATIC_PAGES.filter(
        (page) =>
            page.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            page.key.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Loading skeleton
    if (loading) {
        return (
            <div className={cn('space-y-4', className)}>
                <div className="h-10 bg-[#E2E6EA] rounded animate-pulse" />
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-16 bg-[#E2E6EA] rounded animate-pulse" />
                ))}
            </div>
        );
    }

    return (
        <div className={cn('flex flex-col h-full', className)}>
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A6A7E]" />
                    <input
                        type="text"
                        placeholder="Search pages..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E6EA] bg-white text-sm focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/40 focus:outline-none"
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
            </div>

            {/* Results count */}
            <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs text-[#5A6A7E]">
                    {filteredPages.length} pages
                </span>
            </div>

            {/* Page List */}
            <div className="flex-1 overflow-auto -mx-2 px-2">
                <div className="space-y-2 pb-4">
                    {filteredPages.length === 0 ? (
                        <div className="text-center py-8 text-[#5A6A7E]">
                            <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No pages found</p>
                            <p className="text-xs">Try adjusting your search</p>
                        </div>
                    ) : (
                        filteredPages.map((page) => {
                            const isSelected = selectedPageKey === page.key;
                            const config = PAGE_TYPE_CONFIG[page.type];
                            const Icon = config.icon;

                            return (
                                <button
                                    key={page.key}
                                    onClick={() => onSelect(page)}
                                    className={cn(
                                        'w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-all',
                                        'hover:bg-[#F4F6F8] focus:outline-none focus:ring-2 focus:ring-[#1D5394]/20',
                                        isSelected && 'bg-[#1D5394]/10 ring-1 ring-[#1D5394]/20'
                                    )}
                                >
                                    <div className={cn(
                                        'flex-shrink-0 w-8 h-8 rounded-md flex items-center justify-center text-white',
                                        config.color
                                    )}>
                                        <Icon className="w-4 h-4" />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className={cn(
                                                'font-medium text-sm truncate',
                                                isSelected ? 'text-[#1D5394]' : 'text-[#1D1F26]'
                                            )}>
                                                {page.label}
                                            </span>
                                            {page.hasDynamicRoutes && (
                                                <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#F4F6F8] text-[#5A6A7E] rounded">
                                                    Dynamic
                                                </span>
                                            )}
                                            {isSelected && (
                                                <Check className="w-4 h-4 text-[#1D5394] flex-shrink-0" />
                                            )}
                                        </div>
                                        <div className="text-xs text-[#5A6A7E] truncate">
                                            {page.path}
                                        </div>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Selection indicator */}
            {selectedPageKey && (
                <div className="mt-4 p-3 bg-[#1D5394]/5 rounded-lg border border-[#1D5394]/10">
                    <div className="text-xs text-[#5A6A7E] mb-1">Selected Page</div>
                    <div className="font-medium text-sm text-[#1D1F26]">
                        {filteredPages.find((p) => p.key === selectedPageKey)?.label ?? selectedPageKey}
                    </div>
                </div>
            )}
        </div>
    );
}

// Export additional utilities
export { PAGE_TYPE_CONFIG };
