import type { Staff } from '@/services/adminApi/types';

export type { Staff };

export async function fetchPublicStaff(
    activeOnly: boolean,
    lang: string
): Promise<{ data: Staff[] }> {
    const params = new URLSearchParams({ active_only: String(activeOnly) });
    if (lang && lang !== 'pl') params.append('lang', lang);
    const res = await fetch(`/api/staff?${params}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Staff API ${res.status}`);
    return res.json() as Promise<{ data: Staff[] }>;
}
