import { useState, useEffect } from 'react';
import { logger } from '@/lib/client-logger';
import { adminApi } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export interface SpecialtyPublic {
    id: number;
    label_key: string;
    image_url: string;
    order_index: number;
    is_active: number;
    created_at: string;
    updated_at: string;
}

export function useSpecialties() {
    const [specialties, setSpecialties] = useState<SpecialtyPublic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetchWithRetry(() => adminApi.getSpecialties());
                setSpecialties((response.data as SpecialtyPublic[]) || []);
            } catch (err) {
                logger.error('Failed to fetch specialties:', { error: err });
                setError('Failed to load specialties');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    return { specialties, loading, error };
}
