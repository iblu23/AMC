'use client';

import { useState, useEffect } from 'react';
import { useAdminApi } from '@/hooks/useAdminApi';

export default function AuthDebugComponent() {
    const adminApi = useAdminApi();
    const [debugInfo, setDebugInfo] = useState<string>('Loading debug info...');

    useEffect(() => {
        const debugAuth = () => {
            const token = adminApi.getToken();
            const hasToken = adminApi.hasClientToken();
            const cookies = typeof window !== 'undefined' ? document.cookie : 'No window object';
            
            setDebugInfo(`
Token: ${token || 'null'}
Has Token: ${hasToken}
Cookies: ${cookies}
            `);
        };

        debugAuth();
    }, [adminApi]);

    return (
        <div className="p-4 border rounded-lg bg-gray-50 text-xs font-mono">
            <h3 className="font-semibold mb-2">Auth Debug Info</h3>
            <pre className="whitespace-pre-wrap">{debugInfo}</pre>
        </div>
    );
}
