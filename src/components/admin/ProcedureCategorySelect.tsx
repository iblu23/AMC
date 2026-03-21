'use client';

import { useState, useEffect } from 'react';
import { adminApi, type ProcedureCategory } from '../../services/adminApi';
import { logger } from '@/lib/client-logger';

interface ProcedureCategorySelectProps {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    placeholder?: string;
    required?: boolean;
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
}: ProcedureCategorySelectProps) {
    const [categories, setCategories] = useState<ProcedureCategory[]>(cachedCategories ?? []);
    const [loading, setLoading] = useState(!cachedCategories);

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

    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={className}
            required={required}
            disabled={loading}
        >
            <option value="">{loading ? 'Ładowanie…' : placeholder}</option>
            {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                    {cat.name}
                    {!cat.is_active ? ' (nieaktywna)' : ''}
                </option>
            ))}
        </select>
    );
}

/** Imperatively bust the in-memory cache so next mount re-fetches. */
export function invalidateProcedureCategoryCache() {
    cachedCategories = null;
    cacheTimestamp = 0;
}
