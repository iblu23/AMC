import { useState } from 'react';
import type { ViewMode } from '../types';

export function useLocalSeoFiltersState() {
    const [searchQuery, setSearchQuery] = useState('');
    const [filterEntityType, setFilterEntityType] = useState('');
    const [filterAiStatus, setFilterAiStatus] = useState('');
    const [filterPublished, setFilterPublished] = useState<boolean | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [page, setPage] = useState(0);

    return {
        searchQuery,
        setSearchQuery,
        filterEntityType,
        setFilterEntityType,
        filterAiStatus,
        setFilterAiStatus,
        filterPublished,
        setFilterPublished,
        viewMode,
        setViewMode,
        page,
        setPage,
    };
}
