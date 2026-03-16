import {
    ArchiveRestore,
    CheckSquare,
    Edit3,
    Eye,
    EyeOff,
    Filter,
    Globe,
    History,
    Languages,
    MapPin,
    Sparkles,
    Square,
    Trash2,
} from 'lucide-react';
import type { ContentLocationItem } from '@/services/adminApi';
import {
    AI_STATUSES,
    ENTITY_TYPES,
    ITEMS_PER_PAGE,
    formatDate,
    formatEntityTypeLabel,
    statusColor,
    type ViewMode,
} from './types';

interface LocationGridProps {
    loading: boolean;
    items: ContentLocationItem[];
    total: number;
    page: number;
    totalPages: number;
    searchQuery: string;
    filterEntityType: string;
    filterAiStatus: string;
    filterPublished: boolean | null;
    viewMode: ViewMode;
    selectedIds: Set<number>;
    allSelected: boolean;
    bulkLoading: boolean;
    translatingItemId: number | null;
    onSearchQueryChange: (value: string) => void;
    onFilterEntityTypeChange: (value: string) => void;
    onFilterAiStatusChange: (value: string) => void;
    onFilterPublishedChange: (value: boolean | null) => void;
    onPageChange: (value: number) => void;
    onSelectToggle: (id: number) => void;
    onSelectAllToggle: () => void;
    onBulkAction: (action: string) => void;
    onClearSelection: () => void;
    onTogglePublish: (item: ContentLocationItem) => void;
    onRestore: (ids: number[]) => void;
    onPreview: (item: ContentLocationItem) => void;
    onAiTranslate: (item: ContentLocationItem) => void;
    onTranslations: (item: ContentLocationItem) => void;
    onEdit: (item: ContentLocationItem) => void;
    onRevisions: (id: number) => void;
    onDelete: (id: number) => void;
}

export default function LocationGrid({
    loading,
    items,
    total,
    page,
    totalPages,
    searchQuery,
    filterEntityType,
    filterAiStatus,
    filterPublished,
    viewMode,
    selectedIds,
    allSelected,
    bulkLoading,
    translatingItemId,
    onSearchQueryChange,
    onFilterEntityTypeChange,
    onFilterAiStatusChange,
    onFilterPublishedChange,
    onPageChange,
    onSelectToggle,
    onSelectAllToggle,
    onBulkAction,
    onClearSelection,
    onTogglePublish,
    onRestore,
    onPreview,
    onAiTranslate,
    onTranslations,
    onEdit,
    onRevisions,
    onDelete,
}: LocationGridProps) {
    return (
        <>
            <div className="rounded-xl border border-[#E8E3E1]/60 bg-white p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8FA0B4]" />
                    <input
                        type="text"
                        placeholder="Search by title, location, entity..."
                        value={searchQuery}
                        onChange={(e) => onSearchQueryChange(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E8E3E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30 focus:border-[#CEA277]"
                    />
                </div>
                <select
                    value={filterEntityType}
                    onChange={(e) => onFilterEntityTypeChange(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#2D202C] bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                >
                    {ENTITY_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.label}
                        </option>
                    ))}
                </select>
                <select
                    value={filterAiStatus}
                    onChange={(e) => onFilterAiStatusChange(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#2D202C] bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                >
                    {AI_STATUSES.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.label}
                        </option>
                    ))}
                </select>
                <select
                    value={filterPublished === null ? '' : filterPublished ? 'true' : 'false'}
                    onChange={(e) => {
                        const value = e.target.value;
                        onFilterPublishedChange(value === '' ? null : value === 'true');
                    }}
                    className="px-3 py-2 rounded-lg border border-[#E8E3E1] text-sm text-[#2D202C] bg-white focus:outline-none focus:ring-2 focus:ring-[#CEA277]/30"
                >
                    <option value="">All publish states</option>
                    <option value="true">Published</option>
                    <option value="false">Unpublished</option>
                </select>
                <Filter className="w-4 h-4 text-[#8FA0B4]" />
            </div>

            {selectedIds.size > 0 && (
                <div className="rounded-xl border border-[#CEA277]/30 bg-[#CEA277]/5 p-3 flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-[#2D202C]">
                        {selectedIds.size} selected
                    </span>
                    {viewMode === 'grid' ? (
                        <>
                            <button
                                onClick={() => onBulkAction('publish')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 hover:bg-emerald-200 disabled:opacity-50 transition-colors"
                            >
                                Publish
                            </button>
                            <button
                                onClick={() => onBulkAction('unpublish')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:opacity-50 transition-colors"
                            >
                                Unpublish
                            </button>
                            <button
                                onClick={() => onBulkAction('delete')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50 transition-colors"
                            >
                                Move to Trash
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() => onBulkAction('restore')}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50 transition-colors"
                            >
                                Restore All
                            </button>
                            <button
                                onClick={() => {
                                    if (
                                        confirm(
                                            'Permanently delete selected items? This cannot be undone.'
                                        )
                                    ) {
                                        onBulkAction('permanent_delete');
                                    }
                                }}
                                disabled={bulkLoading}
                                className="px-3 py-1.5 rounded-full text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50 transition-colors"
                            >
                                Permanently Delete
                            </button>
                        </>
                    )}
                    <button
                        onClick={onClearSelection}
                        className="ml-auto text-xs text-[#5A6A7E] hover:text-[#2D202C]"
                    >
                        Clear
                    </button>
                </div>
            )}

            {loading && (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#F0E8EF] border-t-[#CEA277]" />
                    <p className="text-sm text-[#8FA0B4]">Loading local SEO pages…</p>
                </div>
            )}

            {!loading && items.length === 0 && (
                <div className="py-16 text-center text-[#8FA0B4]">
                    <Globe className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-lg font-medium text-[#2D202C]">
                        {viewMode === 'trash' ? 'Trash is empty' : 'No local SEO pages found'}
                    </p>
                    <p className="text-sm mt-1">
                        {viewMode === 'trash'
                            ? 'Deleted pages will appear here for recovery'
                            : 'Generate pages from this Local SEO dashboard or adjust your filters'}
                    </p>
                </div>
            )}

            {!loading && items.length > 0 && (
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-[#5A6A7E] border-b border-[#E8ECF0] bg-[#FAFBFD]">
                                    <th className="py-3 pl-4 pr-2 w-10">
                                        <button
                                            onClick={onSelectAllToggle}
                                            className="text-[#8FA0B4] hover:text-[#2D202C]"
                                        >
                                            {allSelected ? (
                                                <CheckSquare className="w-4 h-4" />
                                            ) : (
                                                <Square className="w-4 h-4" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3 px-3 font-medium">Entity / Location</th>
                                    <th className="py-3 px-3 font-medium">Type</th>
                                    <th className="py-3 px-3 font-medium">AI Status</th>
                                    <th className="py-3 px-3 font-medium">Published</th>
                                    <th className="py-3 px-3 font-medium text-right">Views</th>
                                    <th className="py-3 px-3 font-medium">Updated</th>
                                    <th className="py-3 px-3 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr
                                        key={item.id}
                                        className={`border-b border-[#F0F3F6] transition-colors hover:bg-[#F7F5F4]/50 ${
                                            selectedIds.has(item.id) ? 'bg-[#CEA277]/5' : ''
                                        }`}
                                    >
                                        <td className="py-3 pl-4 pr-2">
                                            <button
                                                onClick={() => onSelectToggle(item.id)}
                                                className="text-[#8FA0B4] hover:text-[#2D202C]"
                                            >
                                                {selectedIds.has(item.id) ? (
                                                    <CheckSquare className="w-4 h-4 text-[#CEA277]" />
                                                ) : (
                                                    <Square className="w-4 h-4" />
                                                )}
                                            </button>
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="font-medium text-[#2D202C] truncate max-w-[300px]">
                                                {item.entity?.name ?? `Entity #${item.entityId}`}
                                            </div>
                                            <div className="text-xs text-[#8FA0B4] flex items-center gap-1 mt-0.5">
                                                <MapPin className="w-3 h-3" />
                                                {item.location?.name ??
                                                    `Location #${item.locationId}`}
                                                {item.location?.country
                                                    ? `, ${item.location.country}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-[#F0E8EF] text-[#2D202C] capitalize">
                                                {formatEntityTypeLabel(item.entityType)}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3">
                                            <span
                                                className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(item.aiContentStatus)}`}
                                            >
                                                {item.aiContentStatus.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3">
                                            <button
                                                onClick={() => onTogglePublish(item)}
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
                                                    item.isPublished
                                                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                                }`}
                                            >
                                                {item.isPublished ? (
                                                    <Eye className="w-3 h-3" />
                                                ) : (
                                                    <EyeOff className="w-3 h-3" />
                                                )}
                                                {item.isPublished ? 'Live' : 'Draft'}
                                            </button>
                                        </td>
                                        <td className="py-3 px-3 text-right font-medium text-[#2D202C]">
                                            {(item.pageViews ?? 0).toLocaleString()}
                                        </td>
                                        <td className="py-3 px-3 text-xs text-[#8FA0B4]">
                                            {formatDate(item.updatedAt)}
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="flex items-center justify-end gap-1">
                                                {viewMode === 'trash' ? (
                                                    <button
                                                        onClick={() => onRestore([item.id])}
                                                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                                                        title="Restore"
                                                    >
                                                        <ArchiveRestore className="w-4 h-4" />
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button
                                                            onClick={() => onPreview(item)}
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="Preview"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => onAiTranslate(item)}
                                                            disabled={translatingItemId === item.id}
                                                            className="p-1.5 rounded-lg text-[#CEA277] hover:bg-[#F0E8EF]/60 transition-colors disabled:opacity-50"
                                                            title="AI Translate"
                                                        >
                                                            <Sparkles
                                                                className={`w-4 h-4 ${translatingItemId === item.id ? 'animate-pulse' : ''}`}
                                                            />
                                                        </button>
                                                        <button
                                                            onClick={() => onTranslations(item)}
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="View translations"
                                                        >
                                                            <Languages className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => onEdit(item)}
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="Edit"
                                                        >
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => onRevisions(item.id)}
                                                            className="p-1.5 rounded-lg text-[#5A6A7E] hover:bg-[#F0E8EF]/60 transition-colors"
                                                            title="History"
                                                        >
                                                            <History className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => onDelete(item.id)}
                                                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-[#E8ECF0]">
                            <p className="text-xs text-[#8FA0B4]">
                                Showing {page * ITEMS_PER_PAGE + 1}-
                                {Math.min((page + 1) * ITEMS_PER_PAGE, total)} of {total}
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => onPageChange(Math.max(0, page - 1))}
                                    disabled={page === 0}
                                    className="px-3 py-1.5 rounded-lg border border-[#E8E3E1] text-xs text-[#5A6A7E] disabled:opacity-40 hover:bg-[#F0E8EF]/40 transition-colors"
                                >
                                    Previous
                                </button>
                                <span className="text-xs text-[#5A6A7E] px-2">
                                    {page + 1} / {totalPages}
                                </span>
                                <button
                                    onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
                                    disabled={page >= totalPages - 1}
                                    className="px-3 py-1.5 rounded-lg border border-[#E8E3E1] text-xs text-[#5A6A7E] disabled:opacity-40 hover:bg-[#F0E8EF]/40 transition-colors"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
