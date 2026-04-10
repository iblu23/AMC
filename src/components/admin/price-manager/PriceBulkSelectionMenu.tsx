'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, ChevronDown, Square } from 'lucide-react';
import type { PriceManagerEntry } from '@/services/adminApi';

type PriceBulkSelectionMenuProps = {
    entries: PriceManagerEntry[];
    selectedIds: Set<number>;
    onToggleSelect: (id: number) => void;
    onSelectAll: (ids: number[], selected: boolean) => void;
};

export default function PriceBulkSelectionMenu({
    entries,
    selectedIds,
    onToggleSelect,
    onSelectAll,
}: PriceBulkSelectionMenuProps) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            if (!menuRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    const visibleIds = useMemo(() => entries.map((entry) => entry.id), [entries]);
    const selectedVisibleCount = useMemo(
        () => visibleIds.filter((id) => selectedIds.has(id)).length,
        [selectedIds, visibleIds]
    );
    const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;

    return (
        <div ref={menuRef} className="relative">
            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Wybierz pozycje do operacji zbiorczej"
                onClick={() => setOpen((value) => !value)}
                className="flex items-center gap-2 rounded-lg bg-[#F0F4F8] px-3 py-2 text-sm text-[#1A2332] transition-colors duration-200 ease-in-out hover:bg-[#E8ECF0] focus:outline-none focus:ring-2 focus:ring-[#1D5394] focus:ring-offset-2"
            >
                {selectedVisibleCount > 0 ? <CheckSquare size={16} /> : <Square size={16} />}
                Wybierz pozycje
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-[#5A6A7E]">
                    {selectedVisibleCount}
                </span>
                <ChevronDown
                    size={16}
                    className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
                />
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 top-full z-30 mt-2 w-[360px] overflow-hidden rounded-xl border border-[#DDE2E8] bg-white shadow-[0_12px_32px_rgba(45,65,90,0.16)]"
                >
                    <div className="border-b border-[#E8ECF0] px-3 py-2.5">
                        <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5A6A7E]">
                            Wybór pozycji
                        </div>
                        <div className="mt-2 flex gap-2">
                            <button
                                type="button"
                                onClick={() => onSelectAll(visibleIds, !allVisibleSelected)}
                                className="rounded-lg bg-[#EAF1FB] px-2.5 py-1.5 text-xs font-medium text-[#1D5394] transition-colors duration-200 ease-in-out hover:bg-[#DDEAFD]"
                            >
                                {allVisibleSelected ? 'Odznacz wszystkie' : 'Zaznacz wszystkie'}
                            </button>
                            <button
                                type="button"
                                onClick={() => onSelectAll(visibleIds, false)}
                                className="rounded-lg bg-[#F7F9FB] px-2.5 py-1.5 text-xs font-medium text-[#5A6A7E] transition-colors duration-200 ease-in-out hover:bg-[#EEF2F6]"
                            >
                                Wyczyść zaznaczenie
                            </button>
                        </div>
                    </div>

                    {entries.length === 0 ? (
                        <div className="px-3 py-4 text-sm text-[#8FA0B4]">
                            Brak pozycji dla bieżących filtrów.
                        </div>
                    ) : (
                        <div className="max-h-80 overflow-y-auto py-1.5">
                            {entries.map((entry) => {
                                const checked = selectedIds.has(entry.id);

                                return (
                                    <label
                                        key={entry.id}
                                        className="flex cursor-pointer items-start gap-3 px-3 py-2 transition-colors duration-200 ease-in-out hover:bg-[#F7F9FB]"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => onToggleSelect(entry.id)}
                                            className="mt-1 h-4 w-4 rounded border-[#C8D1DB] text-[#1D5394]"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium text-[#1A2332]">
                                                {entry.name}
                                            </span>
                                            <span className="block truncate text-xs text-[#8FA0B4]">
                                                {entry.category || 'Bez kategorii'}
                                                {entry.subcategory ? ` • ${entry.subcategory}` : ''}
                                            </span>
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
