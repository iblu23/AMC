'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import {
    DndContext,
    PointerSensor,
    KeyboardSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    useSortable,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    X,
    GripVertical,
    Star,
    Image as ImageIcon,
    AlertTriangle,
    Check,
    Loader2,
} from 'lucide-react';
import { adminApi, type Procedure } from '../../services/adminApi';

// ─── Types ────────────────────────────────────────────────────────────────────

type FeaturedProceduresPanelProps = {
    onClose: () => void;
    /** Called after any mutation so the parent can refresh its procedure list. */
    onProceduresMutated: () => void;
};

type SaveStatus = { type: 'success' | 'error'; message: string } | null;

// ─── Sortable row ─────────────────────────────────────────────────────────────

type SortableRowProps = {
    procedure: Procedure;
    position: number;
    toggling: boolean;
    onUnfeature: (id: number) => void;
};

function SortableRow({ procedure, position, toggling, onUnfeature }: SortableRowProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: procedure.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        zIndex: isDragging ? 50 : undefined,
        position: isDragging ? ('relative' as const) : undefined,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex items-center gap-2 bg-white border border-[#E8ECF0] rounded-lg px-2 py-1.5 group hover:border-amber-200 hover:shadow-[0_1px_4px_rgba(217,119,6,0.08)] transition-all"
            aria-label={`Wyróżniony zabieg: ${procedure.name}, pozycja ${position}`}
        >
            {/* Position badge */}
            <span className="flex-none w-5 h-5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-bold flex items-center justify-center select-none">
                {position}
            </span>

            {/* Drag handle */}
            <button
                type="button"
                {...attributes}
                {...listeners}
                className="flex-none cursor-grab active:cursor-grabbing rounded p-0.5 text-[#8FA0B4] hover:text-[#1D5394] transition-colors"
                aria-label={`Przeciągnij aby zmienić kolejność zabiegu ${procedure.name}`}
                title="Zmień kolejność"
            >
                <GripVertical size={14} />
            </button>

            {/* Thumbnail */}
            <div className="flex-none w-8 h-8 rounded overflow-hidden bg-[#F0F4F8] border border-[#E8ECF0]">
                {procedure.image_url ? (
                    <Image
                        src={procedure.image_url}
                        alt={procedure.name}
                        width={32}
                        height={32}
                        className="w-full h-full object-cover"
                        unoptimized
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8FA0B4]">
                        <ImageIcon size={12} strokeWidth={1.5} />
                    </div>
                )}
            </div>

            {/* Name + category */}
            <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-[#1A2332] truncate leading-tight">
                    {procedure.name}
                </p>
                {procedure.category && (
                    <p className="text-[9px] text-[#8FA0B4] truncate leading-tight mt-px">
                        {procedure.category}
                        {procedure.subcategory ? ` › ${procedure.subcategory}` : ''}
                    </p>
                )}
            </div>

            {/* Remove from featured */}
            <button
                type="button"
                disabled={toggling}
                onClick={() => onUnfeature(procedure.id)}
                className="flex-none flex items-center gap-0.5 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] font-medium text-amber-700 transition-colors duration-200 ease-in-out hover:bg-amber-100 disabled:opacity-50 disabled:pointer-events-none"
                aria-label={`Usuń zabieg ${procedure.name} z wyróżnionych`}
                title="Usuń z wyróżnionych"
            >
                {toggling ? (
                    <Loader2 size={10} className="animate-spin" />
                ) : (
                    <Star size={10} className="fill-amber-500 stroke-amber-500" />
                )}
                Usuń
            </button>
        </div>
    );
}

// ─── Panel ────────────────────────────────────────────────────────────────────

export default function FeaturedProceduresPanel({
    onClose,
    onProceduresMutated,
}: FeaturedProceduresPanelProps) {
    const [featured, setFeatured] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [saveStatus, setSaveStatus] = useState<SaveStatus>(null);
    const [isDirty, setIsDirty] = useState(false);

    // Stable ref so drag handler always reads latest list
    const featuredRef = useRef(featured);
    featuredRef.current = featured;

    const reorderQueueRef = useRef<Promise<void>>(Promise.resolve());

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const result = await adminApi.getFeaturedProcedures();
            setFeatured(result.data ?? []);
        } catch {
            setSaveStatus({
                type: 'error',
                message: 'Nie udało się załadować wyróżnionych zabiegów',
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    // Auto-dismiss status messages
    useEffect(() => {
        if (!saveStatus) return;
        const t = setTimeout(() => setSaveStatus(null), 4000);
        return () => clearTimeout(t);
    }, [saveStatus]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragEnd = useCallback(
        (event: DragEndEvent) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;

            const current = featuredRef.current;
            const oldIndex = current.findIndex((p) => p.id === active.id);
            const newIndex = current.findIndex((p) => p.id === over.id);
            if (oldIndex === -1 || newIndex === -1) return;

            const reordered = arrayMove(current, oldIndex, newIndex);
            const previous = current;

            // Optimistic update
            setFeatured(reordered);
            setIsDirty(true);

            const items = reordered.map((p, idx) => ({ id: p.id, order_index: idx }));

            reorderQueueRef.current = reorderQueueRef.current.then(async () => {
                setSaving(true);
                try {
                    await adminApi.reorderProcedures(items);
                    setSaveStatus({ type: 'success', message: 'Kolejność zapisana' });
                    setIsDirty(false);
                    onProceduresMutated();
                } catch {
                    setFeatured(previous);
                    setSaveStatus({ type: 'error', message: 'Nie udało się zapisać kolejności' });
                } finally {
                    setSaving(false);
                }
            });
        },
        [onProceduresMutated]
    );

    const handleUnfeature = useCallback(
        async (id: number) => {
            setTogglingId(id);
            const previous = featuredRef.current;

            // Optimistic removal
            setFeatured((prev) => prev.filter((p) => p.id !== id));

            try {
                await adminApi.toggleProcedureFeatured(id);
                onProceduresMutated();
                setSaveStatus({ type: 'success', message: 'Zabieg usunięty z wyróżnionych' });
            } catch {
                setFeatured(previous);
                setSaveStatus({
                    type: 'error',
                    message: 'Nie udało się zmienić statusu wyróżnienia',
                });
            } finally {
                setTogglingId(null);
            }
        },
        [onProceduresMutated]
    );

    return (
        <div
            className="fixed inset-0 z-50 flex items-stretch justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Panel wyróżnionych zabiegów"
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-[#1A2332]/30 backdrop-blur-[2px]"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Panel */}
            <div className="relative z-10 flex flex-col w-full max-w-sm bg-white border-l border-[#DDE2E8] shadow-[0_4px_32px_rgba(29,83,148,0.12)] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#E8ECF0] bg-[#F9FBFD]">
                    <div className="flex items-center gap-2">
                        <Star
                            size={15}
                            className="fill-amber-500 stroke-amber-500"
                            aria-hidden="true"
                        />
                        <h2 className="text-[13px] font-semibold text-[#1A2332]">
                            Wyróżnione zabiegi
                        </h2>
                        {!loading && (
                            <span className="text-[10px] font-medium text-[#8FA0B4] bg-[#F0F4F8] rounded-full px-1.5 py-px">
                                {featured.length}
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-[#5A6A7E] hover:bg-[#EAF1FB] hover:text-[#1D5394] transition-colors"
                        aria-label="Zamknij panel wyróżnionych zabiegów"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* Save status */}
                {saveStatus && (
                    <div
                        role="status"
                        aria-live="polite"
                        className={`mx-3 mt-3 flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-medium ${
                            saveStatus.type === 'success'
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                    >
                        {saveStatus.type === 'success' ? (
                            <Check size={11} aria-hidden="true" />
                        ) : (
                            <AlertTriangle size={11} aria-hidden="true" />
                        )}
                        {saveStatus.message}
                    </div>
                )}

                {/* Help text */}
                <p className="px-4 pt-3 pb-1 text-[10px] text-[#8FA0B4] leading-relaxed">
                    Przeciągnij zabiegi, aby zmienić kolejność na stronie głównej. Kolejność
                    zapisuje się automatycznie.
                </p>

                {/* List */}
                <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
                    {loading ? (
                        <div className="flex justify-center py-10">
                            <Loader2 size={18} className="animate-spin text-[#8FA0B4]" />
                        </div>
                    ) : featured.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 py-10 text-center">
                            <Star
                                size={28}
                                strokeWidth={1}
                                className="text-[#C8D4E0]"
                                aria-hidden="true"
                            />
                            <p className="text-[11px] text-[#8FA0B4]">
                                Brak wyróżnionych zabiegów.
                            </p>
                            <p className="text-[10px] text-[#B0BEC8] leading-relaxed max-w-[200px]">
                                Kliknij gwiazdkę przy zabiegu w głównej liście, aby go wyróżnić.
                            </p>
                        </div>
                    ) : (
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={featured.map((p) => p.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                {featured.map((procedure, idx) => (
                                    <SortableRow
                                        key={procedure.id}
                                        procedure={procedure}
                                        position={idx + 1}
                                        toggling={togglingId === procedure.id}
                                        onUnfeature={handleUnfeature}
                                    />
                                ))}
                            </SortableContext>
                        </DndContext>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 border-t border-[#E8ECF0] bg-[#F9FBFD]">
                    {saving ? (
                        <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#5A6A7E]">
                            <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                            Zapisywanie kolejności…
                        </div>
                    ) : isDirty ? (
                        <p className="text-center text-[10px] text-amber-600">
                            Kolejność została zmieniona i zapisana.
                        </p>
                    ) : (
                        <p className="text-center text-[10px] text-[#8FA0B4]">
                            Przeciągnij, aby zmienić kolejność wyświetlania.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
