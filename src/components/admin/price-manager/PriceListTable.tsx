import {
    Archive,
    ArchiveRestore,
    ChevronDown,
    ChevronRight,
    Clock,
    Copy,
    Edit2,
    Languages,
    Power,
    Trash2,
} from 'lucide-react';
import type { ExchangeRatesSnapshot, PriceManagerEntry } from '../../../services/adminApi';
import { formatCurrencyValue } from '@/lib/currency';
import { buildDisplayPriceText } from '@/components/admin/pricingDisplay';

export type PendingRowAction = {
    id: number;
    type: 'toggle-active' | 'restore' | 'archive' | 'delete-permanent' | 'translate';
} | null;

type PriceListTableProps = {
    groupedEntries: Record<string, PriceManagerEntry[]>;
    collapsedCategories: Set<string>;
    selectedIds: Set<number>;
    statusFilter: 'active' | 'inactive' | 'archived' | '';
    pendingRowAction: PendingRowAction;
    exchangeRatesSnapshot: ExchangeRatesSnapshot | null;
    onToggleCategory: (category: string) => void;
    onToggleSelection: (id: number) => void;
    onSelectCategoryEntries: (categoryEntries: PriceManagerEntry[], checked: boolean) => void;
    onEditPrice: (entry: PriceManagerEntry) => void;
    onOpenDuplicate: (entry: PriceManagerEntry) => void;
    onAutoTranslateEntry: (entry: PriceManagerEntry) => void;
    onToggleActive: (entry: PriceManagerEntry) => void;
    onRestoreEntry: (entry: PriceManagerEntry) => void;
    onArchiveEntry: (entry: PriceManagerEntry) => void;
    onDeleteEntry: (entry: PriceManagerEntry) => void;
    entries: PriceManagerEntry[];
    searchQuery: string;
    categoryFilter: string;
    entriesTotal: number;
    entriesPage: number;
    entriesLimit: number;
    entriesTotalPages: number;
    loading: boolean;
    onEntriesPageChange: (updater: number | ((prev: number) => number)) => void;
};

export default function PriceListTable({
    groupedEntries,
    collapsedCategories,
    selectedIds,
    statusFilter,
    pendingRowAction,
    exchangeRatesSnapshot,
    onToggleCategory,
    onToggleSelection,
    onSelectCategoryEntries,
    onEditPrice,
    onOpenDuplicate,
    onAutoTranslateEntry,
    onToggleActive,
    onRestoreEntry,
    onArchiveEntry,
    onDeleteEntry,
    entries,
    searchQuery,
    categoryFilter,
    entriesTotal,
    entriesPage,
    entriesLimit,
    entriesTotalPages,
    loading,
    onEntriesPageChange,
}: PriceListTableProps) {
    return (
        <>
            {Object.entries(groupedEntries).map(([category, categoryEntries]) => (
                <div key={category} className="mb-4">
                    <button
                        onClick={() => onToggleCategory(category)}
                        className="flex items-center gap-2 text-lg font-semibold text-[#5A6A7E] mb-3 hover:text-[#1A2332] transition-colors"
                    >
                        {collapsedCategories.has(category) ? (
                            <ChevronRight size={20} />
                        ) : (
                            <ChevronDown size={20} />
                        )}
                        {category}
                        <span className="text-xs font-normal bg-[#F0F4F8] px-2 py-0.5 rounded-full">
                            {categoryEntries.length}
                        </span>
                    </button>

                    {!collapsedCategories.has(category) && (
                        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-[#F7F9FB]">
                                    <tr>
                                        <th className="w-10 px-3 py-3">
                                            <input
                                                type="checkbox"
                                                onChange={(event) =>
                                                    onSelectCategoryEntries(
                                                        categoryEntries,
                                                        event.target.checked
                                                    )
                                                }
                                                checked={categoryEntries.every((entry) =>
                                                    selectedIds.has(entry.id)
                                                )}
                                                className="w-4 h-4 rounded text-[#1D5394]"
                                            />
                                        </th>
                                        <th className="px-4 py-3 text-left text-sm font-medium text-[#5A6A7E]">
                                            Nazwa
                                        </th>
                                        <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                            Czas
                                        </th>
                                        <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                            Cena (PLN)
                                        </th>
                                        <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                            Lekarze
                                        </th>
                                        <th className="px-4 py-3 text-center text-sm font-medium text-[#5A6A7E]">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 text-right text-sm font-medium text-[#5A6A7E]">
                                            Akcje
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E8ECF0]">
                                    {categoryEntries.map((entry) => (
                                        <tr
                                            key={entry.id}
                                            className={`hover:bg-[#F7F9FB] ${entry.is_archived ? 'opacity-60' : ''}`}
                                        >
                                            <td className="px-3 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.has(entry.id)}
                                                    onChange={() => onToggleSelection(entry.id)}
                                                    className="w-4 h-4 rounded text-[#1D5394]"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] font-bold text-xs flex-shrink-0">
                                                        {entry.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <span className="font-medium text-[#1A2332] text-sm">
                                                            {entry.name}
                                                        </span>
                                                        {entry.is_price_list_only && (
                                                            <span className="ml-2 inline-flex rounded-full bg-[#EAF1FB] px-2 py-0.5 text-[11px] font-medium text-[#1D5394]">
                                                                Tylko cennik
                                                            </span>
                                                        )}
                                                        {!entry.is_active && !entry.is_archived && (
                                                            <span className="ml-2 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                                                                DON'T SHOW
                                                            </span>
                                                        )}
                                                        {entry.subcategory && (
                                                            <span className="block text-xs text-[#8FA0B4]">
                                                                {entry.subcategory}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="flex items-center justify-center gap-1 text-sm text-[#5A6A7E]">
                                                    <Clock size={14} /> {entry.duration_minutes} min
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <span className="text-[#1D5394] font-semibold text-sm">
                                                    {entry.price_text ||
                                                        formatCurrencyValue(entry.price, 'PLN')}
                                                </span>
                                                {exchangeRatesSnapshot && entry.price > 0 && (
                                                    <span className="block text-xs text-[#8FA0B4]">
                                                        {buildDisplayPriceText(
                                                            entry.price,
                                                            exchangeRatesSnapshot
                                                        )}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="text-sm text-[#5A6A7E]">
                                                    {entry.assigned_staff_count}
                                                    {entry.doctor_override_count > 0 && (
                                                        <span
                                                            className="ml-1 text-amber-600"
                                                            title="Ceny lekarzy"
                                                        >
                                                            +{entry.doctor_override_count}
                                                        </span>
                                                    )}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {entry.is_archived ? (
                                                    <span className="px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-700">
                                                        Archiwum
                                                    </span>
                                                ) : entry.is_active ? (
                                                    <span className="px-2 py-1 text-xs rounded-full bg-[#EAF6EF] text-[#0F7A52]">
                                                        Aktywny
                                                    </span>
                                                ) : (
                                                    <div className="inline-flex flex-col items-center gap-1">
                                                        <span className="px-2 py-1 text-xs rounded-full bg-[#F0F4F8] text-[#5A6A7E]">
                                                            Nieaktywny
                                                        </span>
                                                        <span className="px-2 py-1 text-xs rounded-full bg-rose-100 text-rose-700">
                                                            DON'T SHOW
                                                        </span>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    {entry.is_archived ? (
                                                        <button
                                                            onClick={() => onRestoreEntry(entry)}
                                                            disabled={
                                                                pendingRowAction?.id === entry.id
                                                            }
                                                            className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Przywróć"
                                                        >
                                                            <ArchiveRestore size={16} />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => onToggleActive(entry)}
                                                            disabled={
                                                                pendingRowAction?.id === entry.id
                                                            }
                                                            className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${entry.is_active ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-50' : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'}`}
                                                            title={
                                                                entry.is_active
                                                                    ? 'Dezaktywuj'
                                                                    : 'Aktywuj'
                                                            }
                                                        >
                                                            <Power size={16} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => onEditPrice(entry)}
                                                        disabled={pendingRowAction?.id === entry.id}
                                                        className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                        title="Edytuj cenę"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => onOpenDuplicate(entry)}
                                                        disabled={pendingRowAction?.id === entry.id}
                                                        className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors"
                                                        title="Duplikuj"
                                                    >
                                                        <Copy size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => onAutoTranslateEntry(entry)}
                                                        disabled={pendingRowAction?.id === entry.id}
                                                        className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors disabled:opacity-50"
                                                        title="Auto-tłumacz"
                                                    >
                                                        <Languages size={16} />
                                                    </button>
                                                    {!entry.is_archived && (
                                                        <button
                                                            onClick={() => onArchiveEntry(entry)}
                                                            disabled={
                                                                pendingRowAction?.id === entry.id
                                                            }
                                                            className="p-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                                                            title="Archiwizuj"
                                                        >
                                                            <Archive size={16} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => onDeleteEntry(entry)}
                                                        disabled={pendingRowAction?.id === entry.id}
                                                        className="p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                                                        title="Usuń trwale"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            ))}

            {entries.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">
                    {searchQuery || categoryFilter || statusFilter
                        ? 'Brak wyników dla podanych filtrów'
                        : 'Brak zabiegów w systemie'}
                </div>
            )}

            {entriesTotal > 0 && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <span className="text-sm text-[#5A6A7E]">
                        Wyniki {(entriesPage - 1) * entriesLimit + 1}–
                        {Math.min(entriesPage * entriesLimit, entriesTotal)} z {entriesTotal}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onEntriesPageChange((prev) => Math.max(1, prev - 1))}
                            disabled={entriesPage <= 1 || loading}
                            className="px-3 py-1.5 text-sm rounded-lg bg-[#F0F4F8] hover:bg-[#E8ECF0] disabled:opacity-40 transition-colors"
                        >
                            Poprzednia
                        </button>
                        <span className="px-2 text-sm text-[#5A6A7E]">
                            Strona {entriesPage} / {Math.max(entriesTotalPages, 1)}
                        </span>
                        <button
                            onClick={() =>
                                onEntriesPageChange((prev) =>
                                    Math.min(Math.max(entriesTotalPages, 1), prev + 1)
                                )
                            }
                            disabled={entriesPage >= entriesTotalPages || loading}
                            className="px-3 py-1.5 text-sm rounded-lg bg-[#F0F4F8] hover:bg-[#E8ECF0] disabled:opacity-40 transition-colors"
                        >
                            Następna
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
