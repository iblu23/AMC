'use client';

import { useState, useEffect } from 'react';
import { adminApi, type ProcedureCategory } from '../../services/adminApi';
import { logger } from '@/lib/client-logger';
import { Trash2 } from 'lucide-react';

interface ProcedureCategorySelectProps {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    placeholder?: string;
    required?: boolean;
    allowDelete?: boolean;
    onDeleteSuccess?: (deletedCategoryName: string) => void;
}

let cachedCategories: ProcedureCategory[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30_000;

/**
 * Shared dropdown populated from the `procedure_categories` table.
 * Caches the result in-memory so multiple mounts in the same page
 * don't fire redundant fetches.
 */
export default function ProcedureCategorySelect({
    value,
    onChange,
    className = 'w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent',
    placeholder = '— Wybierz kategorię —',
    required = false,
    allowDelete = false,
    onDeleteSuccess,
}: ProcedureCategorySelectProps) {
    const [categories, setCategories] = useState<ProcedureCategory[]>(cachedCategories ?? []);
    const [loading, setLoading] = useState(!cachedCategories);
    const [deleting, setDeleting] = useState(false);

    const selectedCategory = categories.find((cat) => cat.name === value);

    useEffect(() => {
        if (cachedCategories && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
            setCategories(cachedCategories);
            setLoading(false);
            return;
        }

        let cancelled = false;

        (async () => {
            try {
                const res = await adminApi.getProcedureCategories(false);
                const data = res.data ?? [];
                if (!cancelled) {
                    cachedCategories = data;
                    cacheTimestamp = Date.now();
                    setCategories(data);
                }
            } catch (err) {
                logger.warn('ProcedureCategorySelect: Failed to load categories', {
                    error: err instanceof Error ? err : new Error(String(err)),
                });
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleDeleteCategory = async () => {
        if (!selectedCategory || deleting) return;

        const confirmed =
            typeof window !== 'undefined' &&
            window.confirm(
                `Usunac kategorie "${selectedCategory.name}" z bazy danych? Tej operacji nie mozna cofnac.`
            );

        if (!confirmed) return;

        setDeleting(true);
        try {
            await adminApi.deleteProcedureCategory(selectedCategory.id);

            const nextCategories = categories.filter((cat) => cat.id !== selectedCategory.id);
            cachedCategories = nextCategories;
            cacheTimestamp = Date.now();
            setCategories(nextCategories);

            if (value === selectedCategory.name) {
                onChange('');
            }

            onDeleteSuccess?.(selectedCategory.name);
        } catch (err) {
            logger.warn('ProcedureCategorySelect: Failed to delete category', {
                error: err instanceof Error ? err : new Error(String(err)),
                categoryId: selectedCategory.id,
                categoryName: selectedCategory.name,
            });
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="flex items-center gap-2">
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={className}
                required={required}
                disabled={loading || deleting}
            >
                <option value="">{loading ? 'Ladowanie…' : placeholder}</option>
                {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                        {cat.name}
                        {!cat.is_active ? ' (nieaktywna)' : ''}
                    </option>
                ))}
            </select>

            {allowDelete && (
                <button
                    type="button"
                    onClick={() => void handleDeleteCategory()}
                    disabled={!selectedCategory || loading || deleting}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 transition-colors duration-200 ease-in-out hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    title="Usun wybrana kategorie z bazy"
                    aria-label="Usun wybrana kategorie z bazy"
                >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{deleting ? 'Usuwanie…' : 'Usun'}</span>
                </button>
            )}
        </div>
    );
}

/** Imperatively bust the in-memory cache so next mount re-fetches. */
export function invalidateProcedureCategoryCache() {
    cachedCategories = null;
    cacheTimestamp = 0;
}
