'use client';

import { useState } from 'react';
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
import type { ManagedSubcategoryOption, PriceManagerEntry } from '@/services/adminApi';
import type {
    ManagedTaxonomyLocale,
    ManagedTaxonomyLocaleLabels,
} from '@/lib/pricing/taxonomyTranslation';
import { Check, ChevronDown, ChevronUp, Edit2, GripVertical, Plus, Trash2, X } from 'lucide-react';

const LOCALE_FIELDS: Array<{ key: ManagedTaxonomyLocale; label: string }> = [
    { key: 'pl', label: 'PL' },
    { key: 'en', label: 'EN' },
    { key: 'de', label: 'DE' },
];

const toDraftLabels = (
    labels?: ManagedTaxonomyLocaleLabels | null
): Record<ManagedTaxonomyLocale, string> => ({
    pl: labels?.pl ?? '',
    en: labels?.en ?? '',
    de: labels?.de ?? '',
});

const normalizeDraftLabels = (
    labels: Record<ManagedTaxonomyLocale, string>
): ManagedTaxonomyLocaleLabels | null => {
    const normalized = LOCALE_FIELDS.reduce<ManagedTaxonomyLocaleLabels>((acc, field) => {
        const trimmed = labels[field.key].trim();
        if (trimmed) {
            acc[field.key] = trimmed;
        }
        return acc;
    }, {});

    return Object.keys(normalized).length > 0 ? normalized : null;
};

const areLabelsEqual = (
    left?: ManagedTaxonomyLocaleLabels | null,
    right?: ManagedTaxonomyLocaleLabels | null
): boolean => {
    const normalizedLeft = normalizeDraftLabels(toDraftLabels(left));
    const normalizedRight = normalizeDraftLabels(toDraftLabels(right));

    return JSON.stringify(normalizedLeft ?? null) === JSON.stringify(normalizedRight ?? null);
};

function LocalizedLabelsEditor({
    labels,
    onChange,
}: {
    labels: Record<ManagedTaxonomyLocale, string>;
    onChange: (locale: ManagedTaxonomyLocale, value: string) => void;
}) {
    return (
        <div className="grid gap-2 sm:grid-cols-3">
            {LOCALE_FIELDS.map((field) => (
                <label
                    key={field.key}
                    className="flex flex-col gap-1 text-[11px] font-medium text-[#5B6B7F]"
                >
                    <span>{field.label}</span>
                    <input
                        value={labels[field.key]}
                        onChange={(event) => onChange(field.key, event.target.value)}
                        placeholder={`Etykieta ${field.label}`}
                        className="px-2 py-1.5 text-sm border border-[#C8D1DB] rounded focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30"
                    />
                </label>
            ))}
        </div>
    );
}

// ── Sortable Row ───────────────────────────────────────────────────────────────

type SortableSubcategoryRowProps = {
    subcategory: ManagedSubcategoryOption;
    usageCount: number;
    isFirst: boolean;
    isLast: boolean;
    onEdit: (
        id: number,
        input: {
            name: string;
            description?: string | null;
            is_visible?: boolean;
            localized_labels?: ManagedTaxonomyLocaleLabels | null;
        }
    ) => Promise<void>;
    onDelete: (id: number, name: string) => void;
    onMoveUp: (id: number) => void;
    onMoveDown: (id: number) => void;
};

function SortableSubcategoryRow({
    subcategory,
    usageCount,
    isFirst,
    isLast,
    onEdit,
    onDelete,
    onMoveUp,
    onMoveDown,
}: SortableSubcategoryRowProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(subcategory.name);
    const [draftLabels, setDraftLabels] = useState(toDraftLabels(subcategory.localized_labels));
    const [saving, setSaving] = useState(false);

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: subcategory.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        zIndex: isDragging ? 50 : undefined,
        position: isDragging ? ('relative' as const) : undefined,
    };

    const resetDraft = () => {
        setDraft(subcategory.name);
        setDraftLabels(toDraftLabels(subcategory.localized_labels));
    };

    const handleSave = async () => {
        const trimmed = draft.trim();
        const normalizedLabels = normalizeDraftLabels(draftLabels);
        if (
            !trimmed ||
            (trimmed === subcategory.name &&
                areLabelsEqual(subcategory.localized_labels, normalizedLabels))
        ) {
            setEditing(false);
            resetDraft();
            return;
        }
        setSaving(true);
        try {
            await onEdit(subcategory.id, {
                name: trimmed,
                description: subcategory.description,
                is_visible: true,
                localized_labels: normalizedLabels,
            });
            setEditing(false);
        } catch {
            resetDraft();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex items-start gap-2 py-2.5 px-3 hover:bg-[#F7F9FB] group transition-colors duration-100"
        >
            <button
                type="button"
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-1 text-[#C8D1DB] hover:text-[#1D5394] rounded transition-colors flex-shrink-0"
                aria-label={`Zmień kolejność: ${subcategory.name}`}
                title="Przeciągnij, aby zmienić kolejność"
            >
                <GripVertical size={16} />
            </button>

            {editing ? (
                <div className="flex-1 space-y-2">
                    <input
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSave();
                            }
                            if (e.key === 'Escape') {
                                setEditing(false);
                                resetDraft();
                            }
                        }}
                        className="w-full px-2 py-1 text-sm border border-[#1D5394] rounded focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30"
                    />
                    <LocalizedLabelsEditor
                        labels={draftLabels}
                        onChange={(locale, value) =>
                            setDraftLabels((current) => ({ ...current, [locale]: value }))
                        }
                    />
                </div>
            ) : (
                <>
                    <div className="flex-1 min-w-0">
                        <span className="block text-sm font-medium text-[#1A2332]">
                            {subcategory.name}
                        </span>
                        {subcategory.localized_labels && (
                            <div className="mt-1 flex flex-wrap gap-1">
                                {LOCALE_FIELDS.map((field) => {
                                    const value = subcategory.localized_labels?.[field.key]?.trim();
                                    if (!value) {
                                        return null;
                                    }

                                    return (
                                        <span
                                            key={field.key}
                                            className="inline-flex text-[10px] px-1.5 py-0.5 rounded bg-[#F0F4F8] text-[#4D6076]"
                                        >
                                            {field.label}: {value}
                                        </span>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                    {usageCount > 0 && (
                        <span className="text-xs text-[#8FA0B4] tabular-nums mr-1">
                            {usageCount} {usageCount === 1 ? 'poz.' : 'poz.'}
                        </span>
                    )}
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                            type="button"
                            onClick={() => onMoveUp(subcategory.id)}
                            disabled={isFirst}
                            className="p-1 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            title="Przesuń wyżej"
                            aria-label="Przesuń podkategorię wyżej"
                        >
                            <ChevronUp size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onMoveDown(subcategory.id)}
                            disabled={isLast}
                            className="p-1 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                            title="Przesuń niżej"
                            aria-label="Przesuń podkategorię niżej"
                        >
                            <ChevronDown size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                resetDraft();
                                setEditing(true);
                            }}
                            className="p-1 text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] rounded transition-colors"
                            title="Edytuj nazwę"
                            aria-label={`Edytuj podkategorię: ${subcategory.name}`}
                        >
                            <Edit2 size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDelete(subcategory.id, subcategory.name)}
                            className="p-1 text-[#8FA0B4] hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Usuń podkategorię"
                            aria-label={`Usuń podkategorię: ${subcategory.name}`}
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                </>
            )}

            {editing && (
                <div className="flex items-start gap-1 self-stretch pt-0.5">
                    <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={saving || !draft.trim()}
                        className="p-1 text-green-600 hover:bg-green-50 rounded disabled:opacity-50 transition-colors"
                        title="Zapisz"
                    >
                        <Check size={15} />
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setEditing(false);
                            resetDraft();
                        }}
                        className="p-1 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded transition-colors"
                        title="Anuluj"
                    >
                        <X size={15} />
                    </button>
                </div>
            )}
        </div>
    );
}

// ── Panel ──────────────────────────────────────────────────────────────────────

export type SubcategoryPanelProps = {
    subcategories: ManagedSubcategoryOption[];
    entries: PriceManagerEntry[];
    onReorder: (ids: number[]) => Promise<void>;
    onCreate: (input: {
        name: string;
        description?: string | null;
        is_visible?: boolean;
        localized_labels?: ManagedTaxonomyLocaleLabels | null;
    }) => Promise<void>;
    onUpdate: (
        id: number,
        input: {
            name: string;
            description?: string | null;
            is_visible?: boolean;
            localized_labels?: ManagedTaxonomyLocaleLabels | null;
        }
    ) => Promise<ManagedSubcategoryOption | undefined>;
    onDelete: (id: number) => Promise<void>;
};

export default function SubcategoryPanel({
    subcategories,
    entries,
    onReorder,
    onCreate,
    onUpdate,
    onDelete,
}: SubcategoryPanelProps) {
    const [adding, setAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const [newLabels, setNewLabels] = useState<Record<ManagedTaxonomyLocale, string>>(
        toDraftLabels(null)
    );
    const [creating, setCreating] = useState(false);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const ordered = [...subcategories]
        .filter((s) => s.name?.trim() && !s.is_deleted)
        .sort(
            (a, b) =>
                a.order_index - b.order_index ||
                a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' })
        );

    // Compute usage counts per subcategory (by id, fall back to name match)
    const usageCountById = new Map<number, number>();
    const usageCountByNameKey = new Map<string, number>();
    for (const entry of entries) {
        if (entry.subcategory_id != null) {
            usageCountById.set(
                entry.subcategory_id,
                (usageCountById.get(entry.subcategory_id) ?? 0) + 1
            );
        } else if (entry.subcategory?.trim()) {
            const key = entry.subcategory.trim().toLocaleLowerCase('pl-PL');
            usageCountByNameKey.set(key, (usageCountByNameKey.get(key) ?? 0) + 1);
        }
    }
    const getUsageCount = (s: ManagedSubcategoryOption): number =>
        (usageCountById.get(s.id) ?? 0) +
        (usageCountByNameKey.get(s.name.trim().toLocaleLowerCase('pl-PL')) ?? 0);

    // Build per-category usage info for badge display
    const categoryUsageById = new Map<number, Set<string>>();
    const categoryUsageByNameKey = new Map<string, Set<string>>();
    for (const entry of entries) {
        const cat = entry.category?.trim();
        if (!cat) continue;
        if (entry.subcategory_id != null) {
            if (!categoryUsageById.has(entry.subcategory_id)) {
                categoryUsageById.set(entry.subcategory_id, new Set());
            }
            categoryUsageById.get(entry.subcategory_id)!.add(cat);
        } else if (entry.subcategory?.trim()) {
            const key = entry.subcategory.trim().toLocaleLowerCase('pl-PL');
            if (!categoryUsageByNameKey.has(key)) {
                categoryUsageByNameKey.set(key, new Set());
            }
            categoryUsageByNameKey.get(key)!.add(cat);
        }
    }
    const getCategorySet = (s: ManagedSubcategoryOption): Set<string> => {
        const nameKey = s.name.trim().toLocaleLowerCase('pl-PL');
        const byId = categoryUsageById.get(s.id) ?? new Set<string>();
        const byName = categoryUsageByNameKey.get(nameKey) ?? new Set<string>();
        return new Set([...byId, ...byName]);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = ordered.findIndex((s) => s.id === active.id);
        const newIndex = ordered.findIndex((s) => s.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const reordered = [...ordered];
        const [moved] = reordered.splice(oldIndex, 1);
        reordered.splice(newIndex, 0, moved);

        void onReorder(reordered.map((s) => s.id));
    };

    const handleMoveUp = (id: number) => {
        const index = ordered.findIndex((s) => s.id === id);
        if (index <= 0) return;
        const reordered = [...ordered];
        const tmp = reordered[index - 1];
        reordered[index - 1] = reordered[index];
        reordered[index] = tmp;
        void onReorder(reordered.map((s) => s.id));
    };

    const handleMoveDown = (id: number) => {
        const index = ordered.findIndex((s) => s.id === id);
        if (index < 0 || index >= ordered.length - 1) return;
        const reordered = [...ordered];
        const tmp = reordered[index + 1];
        reordered[index + 1] = reordered[index];
        reordered[index] = tmp;
        void onReorder(reordered.map((s) => s.id));
    };

    const handleCreate = async () => {
        const trimmed = newName.trim();
        if (!trimmed) return;
        setCreating(true);
        try {
            await onCreate({
                name: trimmed,
                is_visible: true,
                localized_labels: normalizeDraftLabels(newLabels),
            });
            setNewName('');
            setNewLabels(toDraftLabels(null));
            setAdding(false);
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Nie udało się dodać podkategorii');
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (id: number, name: string) => {
        if (
            !confirm(
                `Czy na pewno chcesz usunąć podkategorię „${name}"? Przypisane pozycje stracą to przypisanie.`
            )
        )
            return;
        try {
            await onDelete(id);
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Nie udało się usunąć podkategorii');
        }
    };

    const handleUpdate = async (
        id: number,
        input: {
            name: string;
            description?: string | null;
            is_visible?: boolean;
            localized_labels?: ManagedTaxonomyLocaleLabels | null;
        }
    ) => {
        try {
            await onUpdate(id, input);
        } catch (error) {
            alert(
                error instanceof Error ? error.message : 'Nie udało się zaktualizować podkategorii'
            );
            throw error;
        }
    };

    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 bg-[#F7F9FB] border-b border-[#E8ECF0] flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-[#1A2332]">
                        Podkategorie ({ordered.length})
                    </h3>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">
                        Zarządzaj podkategoriami i ich kolejnością. Zmiana kolejności dotyczy
                        wszystkich kategorii.
                    </p>
                </div>
            </div>

            {/* Subcategory list */}
            {ordered.length === 0 && !adding ? (
                <div className="px-4 py-8 text-center text-sm text-[#8FA0B4]">
                    Brak podkategorii. Dodaj pierwszą poniżej.
                </div>
            ) : (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={ordered.map((s) => s.id)}
                        strategy={verticalListSortingStrategy}
                    >
                        <div className="divide-y divide-[#F0F4F8]">
                            {ordered.map((subcategory, index) => {
                                const cats = getCategorySet(subcategory);
                                return (
                                    <div key={subcategory.id}>
                                        <SortableSubcategoryRow
                                            subcategory={subcategory}
                                            usageCount={getUsageCount(subcategory)}
                                            isFirst={index === 0}
                                            isLast={index === ordered.length - 1}
                                            onEdit={handleUpdate}
                                            onDelete={handleDelete}
                                            onMoveUp={handleMoveUp}
                                            onMoveDown={handleMoveDown}
                                        />
                                        {cats.size > 0 && (
                                            <div className="px-11 pb-2 flex flex-wrap gap-1">
                                                {[...cats].sort().map((cat) => (
                                                    <span
                                                        key={cat}
                                                        className="inline-flex text-[10px] px-1.5 py-0.5 rounded bg-[#EAF1FB] text-[#1D5394] font-medium"
                                                    >
                                                        {cat}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </SortableContext>
                </DndContext>
            )}

            {/* Add new subcategory row */}
            <div className="px-3 py-2.5 border-t border-[#E8ECF0]">
                {adding ? (
                    <div className="flex items-start gap-2">
                        <div className="flex-1 space-y-2">
                            <input
                                autoFocus
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void handleCreate();
                                    }
                                    if (e.key === 'Escape') {
                                        setAdding(false);
                                        setNewName('');
                                        setNewLabels(toDraftLabels(null));
                                    }
                                }}
                                placeholder="Nazwa nowej podkategorii…"
                                className="w-full px-2 py-1.5 text-sm border border-[#C8D1DB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                            />
                            <LocalizedLabelsEditor
                                labels={newLabels}
                                onChange={(locale, value) =>
                                    setNewLabels((current) => ({ ...current, [locale]: value }))
                                }
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => void handleCreate()}
                            disabled={creating || !newName.trim()}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50 transition-colors"
                            title="Utwórz podkategorię"
                        >
                            <Check size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setAdding(false);
                                setNewName('');
                                setNewLabels(toDraftLabels(null));
                            }}
                            className="p-1.5 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded-lg transition-colors"
                            title="Anuluj"
                        >
                            <X size={15} />
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setAdding(true)}
                        className="flex items-center gap-1.5 text-sm text-[#1D5394] hover:text-[#174680] font-medium py-1 transition-colors duration-200"
                    >
                        <Plus size={15} />
                        Dodaj podkategorię
                    </button>
                )}
            </div>
        </div>
    );
}
