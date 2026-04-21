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
import { Check, ChevronDown, ChevronUp, Edit2, GripVertical, Plus, Trash2, X } from 'lucide-react';

// ── Sortable Row ───────────────────────────────────────────────────────────────

type SortableSubcategoryRowProps = {
    subcategory: ManagedSubcategoryOption;
    usageCount: number;
    isFirst: boolean;
    isLast: boolean;
    onEdit: (id: number, name: string) => void;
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

    const handleSave = async () => {
        const trimmed = draft.trim();
        if (!trimmed || trimmed === subcategory.name) {
            setEditing(false);
            setDraft(subcategory.name);
            return;
        }
        setSaving(true);
        try {
            await onEdit(subcategory.id, trimmed);
            setEditing(false);
        } catch {
            setDraft(subcategory.name);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex items-center gap-2 py-2.5 px-3 hover:bg-[#F7F9FB] group transition-colors duration-100"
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
                <>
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
                                setDraft(subcategory.name);
                            }
                        }}
                        className="flex-1 px-2 py-1 text-sm border border-[#1D5394] rounded focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30"
                    />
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
                            setDraft(subcategory.name);
                        }}
                        className="p-1 text-[#8FA0B4] hover:bg-[#E8ECF0] rounded transition-colors"
                        title="Anuluj"
                    >
                        <X size={15} />
                    </button>
                </>
            ) : (
                <>
                    <span className="flex-1 text-sm font-medium text-[#1A2332]">
                        {subcategory.name}
                    </span>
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
                                setDraft(subcategory.name);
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
    }) => Promise<void>;
    onUpdate: (
        id: number,
        input: { name: string; is_visible?: boolean }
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
            await onCreate({ name: trimmed, is_visible: true });
            setNewName('');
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

    const handleUpdate = async (id: number, name: string) => {
        try {
            await onUpdate(id, { name, is_visible: true });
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
                    <div className="flex items-center gap-2">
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
                                }
                            }}
                            placeholder="Nazwa nowej podkategorii…"
                            className="flex-1 px-2 py-1.5 text-sm border border-[#C8D1DB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D5394]/30 focus:border-[#1D5394]"
                        />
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
