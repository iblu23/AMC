'use client';

import { useEffect, useState } from 'react';
import { logger } from '@/lib/client-logger';
import { adminApi } from '@/services/adminApi';

interface ProcedureNameSelectProps {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    placeholder?: string;
    required?: boolean;
}

let cachedProcedureNames: string[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30_000;

const normalizeProcedureNames = (
    procedureNames: string[],
    procedureOptionNames: string[]
): string[] => {
    const uniqueByLower = new Map<string, string>();

    for (const name of [...procedureNames, ...procedureOptionNames]) {
        const normalized = name.trim();
        if (!normalized) continue;

        const key = normalized.toLocaleLowerCase('pl-PL');
        if (!uniqueByLower.has(key)) {
            uniqueByLower.set(key, normalized);
        }
    }

    return [...uniqueByLower.values()].sort((left, right) =>
        left.localeCompare(right, 'pl', { sensitivity: 'base' })
    );
};

export default function ProcedureNameSelect({
    value,
    onChange,
    className = 'w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent bg-white',
    placeholder = '— Wybierz nazwę zabiegu —',
    required = false,
}: ProcedureNameSelectProps) {
    const [procedureNames, setProcedureNames] = useState<string[]>(cachedProcedureNames ?? []);
    const [loading, setLoading] = useState(!cachedProcedureNames);

    useEffect(() => {
        if (cachedProcedureNames && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
            setProcedureNames(cachedProcedureNames);
            setLoading(false);
            return;
        }

        let cancelled = false;

        (async () => {
            try {
                const res = await adminApi.getPriceDropdownOptions();
                const nextProcedureNames = normalizeProcedureNames(
                    res.data?.procedureNames ?? [],
                    (res.data?.procedureOptions ?? []).map((option) => option.name)
                );

                if (!cancelled) {
                    cachedProcedureNames = nextProcedureNames;
                    cacheTimestamp = Date.now();
                    setProcedureNames(nextProcedureNames);
                }
            } catch (err) {
                logger.warn('ProcedureNameSelect: Failed to load procedure names', {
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

    const hasValueOutsideOptions = value.trim() && !procedureNames.includes(value.trim());

    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={className}
            required={required}
            disabled={loading}
        >
            <option value="">{loading ? 'Ładowanie…' : placeholder}</option>
            {procedureNames.map((name) => (
                <option key={name} value={name}>
                    {name}
                </option>
            ))}
            {hasValueOutsideOptions && <option value={value}>{value}</option>}
        </select>
    );
}

export function invalidateProcedureNameCache() {
    cachedProcedureNames = null;
    cacheTimestamp = 0;
}
