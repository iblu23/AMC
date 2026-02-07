import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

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
            try {
                const res = await fetch(`${API_BASE_URL}/specialties`);
                const data = await res.json();
                if (data.success) {
                    setSpecialties(data.data || []);
                } else {
                    setError(data.error || 'Failed to load specialties');
                }
            } catch (err) {
                console.error('Failed to fetch specialties:', err);
                setError('Failed to load specialties');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    return { specialties, loading, error };
}
