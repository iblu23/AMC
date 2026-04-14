import {
    ArrowDown,
    ArrowUp,
    ChevronDown,
    ChevronRight,
    Clock,
    Edit2,
    GripVertical,
    Power,
    Trash2,
} from 'lucide-react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ExchangeRatesSnapshot, PriceManagerEntry } from '@/services/adminApi';
import { formatCurrencyValue } from '@/lib/currency';
import { buildDisplayPriceText } from '@/components/admin/pricingDisplay';
import ActionMenu from '@/components/admin/ActionMenu';

// ─── Sortable Category Wrapper ─────────────

type SortableCategoryProps = {
    category: string;
    categoryEntries: PriceManagerEntry[];
    collapsedCategories: Set<string>;
    pendingRowId: number | null;
    exchangeRates: ExchangeRatesSnapshot | null;
    selectedIds: Set<number>;
    onToggleCategory: (category: string) => void;
    onEdit: (entry: PriceManagerEntry) => void;
    onToggleActive: (entry: PriceManagerEntry) => void;
    onToggleSelect: (id: number) => void;
    onSelectCategory: (ids: number[], selected: boolean) => void;
    onMoveEntry: (entryId: number, direction: 'up' | 'down') => void;
    canManage?: boolean;
};

function SortableCategory({
    category,
    categoryEntries,
    collapsedCategories,
    pendingRowId,
    exchangeRates,
    selectedIds,
    onToggleCategory,
    onEdit,
    onToggleActive,
    onToggleSelect,
    onSelectCategory,
    onMoveEntry,
    canManage,
}: SortableCategoryProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: category,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 1000 : 'auto',
    };

    return (
        <div ref={setNodeRef} style={style} className="mb-4">
            <div className="flex items-center gap-2">
                {canManage && (
                    <button
                        type="button"
                        {...attributes}
                        {...listeners}
                        className="cursor-grab active:cursor-grabbing p-1 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded transition-colors"
                        title="Przeciągnij, aby zmienić kolejność"
                    >
                        <GripVertical size={18} />
                    </button>
                )}
                <button
                    onClick={() => onToggleCategory(category)}
                    className="flex items-center gap-2 text-lg font-semibold text-[#5A6A7E] mb-3 hover:text-[#1A2332] transition-colors flex-1"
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
            </div>

            {!collapsedCategories.has(category) && (
                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-visible ml-6">
                    <table className="w-full">
                        <thead className="bg-[#F7F9FB]">
                            <tr>
                                <th className="pl-4 pr-2 py-3 w-8">
                                    <input
                                        type="checkbox"
                                        aria-label={`Zaznacz wszystkich w kategorii ${category}`}
                                        checked={
                                            categoryEntries.length > 0 &&
                                            categoryEntries.every((e) => selectedIds.has(e.id))
                                        }
                                        ref={(el) => {
                                            if (el)
                                                el.indeterminate =
                                                    categoryEntries.some((e) =>
                                                        selectedIds.has(e.id)
                                                    ) &&
                                                    !categoryEntries.every((e) =>
                                                        selectedIds.has(e.id)
                                                    );
                                        }}
                                        onChange={(ev) =>
                                            onSelectCategory(
                                                categoryEntries.map((e) => e.id),
                                                ev.target.checked
                                            )
                                        }
                                        className="w-4 h-4 rounded border-[#C8D1DB] text-[#1D5394] cursor-pointer"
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
                                    className={`hover:bg-[#F7F9FB] transition-colors duration-150 ${selectedIds.has(entry.id) ? 'bg-[#F0F6FF]' : ''}`}
                                >
                                    <td className="pl-4 pr-2 py-3 w-8">
                                        <input
                                            type="checkbox"
                                            aria-label={`Zaznacz ${entry.name}`}
                                            checked={selectedIds.has(entry.id)}
                                            onChange={() => onToggleSelect(entry.id)}
                                            className="w-4 h-4 rounded border-[#C8D1DB] text-[#1D5394] cursor-pointer"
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
                                                {!entry.is_active && (
                                                    <span className="ml-2 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                                                        Ukryty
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
                                        {exchangeRates && entry.price > 0 && (
                                            <span className="block text-xs text-[#8FA0B4]">
                                                {buildDisplayPriceText(entry.price, exchangeRates)}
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
                                        {entry.is_active ? (
                                            <span className="px-2 py-1 text-xs rounded-full bg-[#EAF6EF] text-[#0F7A52]">
                                                Aktywny
                                            </span>
                                        ) : (
                                            <span className="px-2 py-1 text-xs rounded-full bg-[#F0F4F8] text-[#5A6A7E]">
                                                Nieaktywny
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end">
                                            <ActionMenu
                                                ariaLabel={`Akcje dla ${entry.name}`}
                                                items={[
                                                    {
                                                        key: 'move-up',
                                                        label: 'Przesuń wyżej',
                                                        onSelect: () => onMoveEntry(entry.id, 'up'),
                                                        icon: <ArrowUp size={14} />,
                                                        disabled:
                                                            pendingRowId === entry.id ||
                                                            categoryEntries[0]?.id === entry.id ||
                                                            !canManage,
                                                    },
                                                    {
                                                        key: 'move-down',
                                                        label: 'Przesuń niżej',
                                                        onSelect: () =>
                                                            onMoveEntry(entry.id, 'down'),
                                                        icon: <ArrowDown size={14} />,
                                                        disabled:
                                                            pendingRowId === entry.id ||
                                                            categoryEntries[
                                                                categoryEntries.length - 1
                                                            ]?.id === entry.id ||
                                                            !canManage,
                                                    },
                                                    {
                                                        key: 'edit',
                                                        label: 'Edytuj',
                                                        onSelect: () => onEdit(entry),
                                                        icon: <Edit2 size={14} />,
                                                        disabled: pendingRowId === entry.id,
                                                    },
                                                    {
                                                        key: 'toggle-active',
                                                        label: entry.is_active
                                                            ? 'Dezaktywuj'
                                                            : 'Aktywuj',
                                                        onSelect: () => onToggleActive(entry),
                                                        icon: <Power size={14} />,
                                                        disabled: pendingRowId === entry.id,
                                                    },
                                                    {
                                                        key: 'delete',
                                                        label: selectedIds.has(entry.id)
                                                            ? 'Odznacz'
                                                            : 'Zaznacz do usunięcia',
                                                        onSelect: () => onToggleSelect(entry.id),
                                                        icon: <Trash2 size={14} />,
                                                        disabled: pendingRowId === entry.id,
                                                    },
                                                ]}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

type PriceEntryListProps = {
    groupedEntries: Record<string, PriceManagerEntry[]>;
    collapsedCategories: Set<string>;
    pendingRowId: number | null;
    exchangeRates: ExchangeRatesSnapshot | null;
    selectedIds: Set<number>;
    onToggleCategory: (category: string) => void;
    onEdit: (entry: PriceManagerEntry) => void;
    onToggleActive: (entry: PriceManagerEntry) => void;
    onToggleSelect: (id: number) => void;
    onSelectAll: (ids: number[], selected: boolean) => void;
    entries: PriceManagerEntry[];
    entriesTotal: number;
    entriesPage: number;
    entriesLimit: number;
    entriesTotalPages: number;
    loading: boolean;
    onEntriesPageChange: (page: number | ((prev: number) => number)) => void;
    categoryIds: string[];
    onCategoryDragEnd: (activeId: string, overId: string) => void;
    onMoveEntry: (entryId: number, direction: 'up' | 'down') => void;
    canManage?: boolean;
};

export default function PriceEntryList({
    groupedEntries,
    collapsedCategories,
    pendingRowId,
    exchangeRates,
    selectedIds,
    onToggleCategory,
    onEdit,
    onToggleActive,
    onToggleSelect,
    onSelectAll,
    entries,
    entriesTotal,
    entriesPage,
    entriesLimit,
    entriesTotalPages,
    loading,
    onEntriesPageChange,
    categoryIds,
    onCategoryDragEnd,
    onMoveEntry,
    canManage,
}: PriceEntryListProps) {
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            onCategoryDragEnd(active.id as string, over.id as string);
        }
    };

    const orderedGroupedEntries = categoryIds
        .filter((cat) => groupedEntries[cat])
        .map((cat) => [cat, groupedEntries[cat]] as const);

    const visibleGroupedEntries =
        orderedGroupedEntries.length > 0
            ? orderedGroupedEntries
            : (Object.entries(groupedEntries) as Array<[string, PriceManagerEntry[]]>);

    const enableCategoryDragAndDrop = Boolean(canManage && categoryIds.length > 1);

    return (
        <>
            {enableCategoryDragAndDrop ? (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext items={categoryIds} strategy={verticalListSortingStrategy}>
                        {visibleGroupedEntries.map(([category, categoryEntries]) => (
                            <SortableCategory
                                key={category}
                                category={category}
                                categoryEntries={categoryEntries}
                                collapsedCategories={collapsedCategories}
                                pendingRowId={pendingRowId}
                                exchangeRates={exchangeRates}
                                selectedIds={selectedIds}
                                onToggleCategory={onToggleCategory}
                                onEdit={onEdit}
                                onToggleActive={onToggleActive}
                                onToggleSelect={onToggleSelect}
                                onSelectCategory={onSelectAll}
                                onMoveEntry={onMoveEntry}
                                canManage={canManage}
                            />
                        ))}
                    </SortableContext>
                </DndContext>
            ) : (
                <>
                    {visibleGroupedEntries.map(([category, categoryEntries]) => (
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
                                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-visible">
                                    <table className="w-full">
                                        <thead className="bg-[#F7F9FB]">
                                            <tr>
                                                <th className="pl-4 pr-2 py-3 w-8">
                                                    <input
                                                        type="checkbox"
                                                        aria-label={`Zaznacz wszystkich w kategorii ${category}`}
                                                        checked={
                                                            categoryEntries.length > 0 &&
                                                            categoryEntries.every((e) =>
                                                                selectedIds.has(e.id)
                                                            )
                                                        }
                                                        ref={(el) => {
                                                            if (el)
                                                                el.indeterminate =
                                                                    categoryEntries.some((e) =>
                                                                        selectedIds.has(e.id)
                                                                    ) &&
                                                                    !categoryEntries.every((e) =>
                                                                        selectedIds.has(e.id)
                                                                    );
                                                        }}
                                                        onChange={(ev) =>
                                                            onSelectAll(
                                                                categoryEntries.map((e) => e.id),
                                                                ev.target.checked
                                                            )
                                                        }
                                                        className="w-4 h-4 rounded border-[#C8D1DB] text-[#1D5394] cursor-pointer"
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
                                                    className={`hover:bg-[#F7F9FB] transition-colors duration-150 ${selectedIds.has(entry.id) ? 'bg-[#F0F6FF]' : ''}`}
                                                >
                                                    <td className="pl-4 pr-2 py-3 w-8">
                                                        <input
                                                            type="checkbox"
                                                            aria-label={`Zaznacz ${entry.name}`}
                                                            checked={selectedIds.has(entry.id)}
                                                            onChange={() =>
                                                                onToggleSelect(entry.id)
                                                            }
                                                            className="w-4 h-4 rounded border-[#C8D1DB] text-[#1D5394] cursor-pointer"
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
                                                                {!entry.is_active && (
                                                                    <span className="ml-2 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                                                                        Ukryty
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
                                                            <Clock size={14} />{' '}
                                                            {entry.duration_minutes} min
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <span className="text-[#1D5394] font-semibold text-sm">
                                                            {entry.price_text ||
                                                                formatCurrencyValue(
                                                                    entry.price,
                                                                    'PLN'
                                                                )}
                                                        </span>
                                                        {exchangeRates && entry.price > 0 && (
                                                            <span className="block text-xs text-[#8FA0B4]">
                                                                {buildDisplayPriceText(
                                                                    entry.price,
                                                                    exchangeRates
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
                                                        {entry.is_active ? (
                                                            <span className="px-2 py-1 text-xs rounded-full bg-[#EAF6EF] text-[#0F7A52]">
                                                                Aktywny
                                                            </span>
                                                        ) : (
                                                            <span className="px-2 py-1 text-xs rounded-full bg-[#F0F4F8] text-[#5A6A7E]">
                                                                Nieaktywny
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <button
                                                                onClick={() =>
                                                                    onToggleActive(entry)
                                                                }
                                                                disabled={pendingRowId === entry.id}
                                                                className={`p-2 rounded-lg transition-colors duration-200 ease-in-out disabled:opacity-50 ${
                                                                    entry.is_active
                                                                        ? 'text-amber-600 hover:bg-amber-50'
                                                                        : 'text-emerald-600 hover:bg-emerald-50'
                                                                }`}
                                                                title={
                                                                    entry.is_active
                                                                        ? 'Dezaktywuj'
                                                                        : 'Aktywuj'
                                                                }
                                                            >
                                                                <Power size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    onMoveEntry(entry.id, 'up')
                                                                }
                                                                disabled={
                                                                    pendingRowId === entry.id ||
                                                                    categoryEntries[0]?.id ===
                                                                        entry.id ||
                                                                    !canManage
                                                                }
                                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors duration-200 ease-in-out disabled:opacity-50"
                                                                title="Przesuń wyżej"
                                                            >
                                                                <ArrowUp size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    onMoveEntry(entry.id, 'down')
                                                                }
                                                                disabled={
                                                                    pendingRowId === entry.id ||
                                                                    categoryEntries[
                                                                        categoryEntries.length - 1
                                                                    ]?.id === entry.id ||
                                                                    !canManage
                                                                }
                                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors duration-200 ease-in-out disabled:opacity-50"
                                                                title="Przesuń niżej"
                                                            >
                                                                <ArrowDown size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() => onEdit(entry)}
                                                                disabled={pendingRowId === entry.id}
                                                                className="p-2 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded-lg transition-colors duration-200 ease-in-out"
                                                                title="Edytuj"
                                                            >
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() =>
                                                                    onToggleSelect(entry.id)
                                                                }
                                                                disabled={pendingRowId === entry.id}
                                                                className="p-2 text-[#8FA0B4] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors duration-200 ease-in-out"
                                                                title="Zaznacz do usunięcia"
                                                                aria-pressed={selectedIds.has(
                                                                    entry.id
                                                                )}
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
                </>
            )}

            {entries.length === 0 && (
                <div className="text-center py-12 text-[#5A6A7E]">Brak pozycji cennika</div>
            )}

            {entriesTotal > 0 && entriesTotalPages > 1 && (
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
                            {entriesPage} / {Math.max(entriesTotalPages, 1)}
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
