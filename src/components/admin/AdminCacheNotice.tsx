'use client';

import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export default function AdminCacheNotice() {
    const [visible, setVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.location.pathname.includes('/admin')) {
            return;
        }

        if (!('serviceWorker' in navigator)) {
            return;
        }

        void navigator.serviceWorker.getRegistrations().then((registrations) => {
            if (registrations.length > 0 || Boolean(navigator.serviceWorker.controller)) {
                setVisible(true);
            }
        });
    }, []);

    const handleRefresh = async () => {
        if (refreshing) return;
        setRefreshing(true);

        try {
            if ('serviceWorker' in navigator) {
                const registrations = await navigator.serviceWorker.getRegistrations();
                await Promise.all(registrations.map((registration) => registration.unregister()));
            }

            if ('caches' in window) {
                const cacheKeys = await caches.keys();
                await Promise.all(
                    cacheKeys
                        .filter((key) => key.startsWith('amc-'))
                        .map((key) => caches.delete(key))
                );
            }
        } finally {
            window.location.reload();
        }
    };

    if (!visible) {
        return null;
    }

    return (
        <div className="border-b border-[#E2E6EA] bg-[#F8FBFF] px-4 py-2">
            <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-3 text-xs text-[#1A2332]">
                <p>Jeśli nie widzisz najnowszych zmian w panelu, odśwież dane cache.</p>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#1D5394]/25 px-2.5 py-1 font-medium text-[#1D5394] hover:bg-[#EAF1FB] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
                    {refreshing ? 'Odświeżam…' : 'Odśwież UI'}
                </button>
            </div>
        </div>
    );
}
