'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    RefreshCw,
    CheckCircle,
    AlertTriangle,
    WifiOff,
    Globe,
    Unlink,
    Star,
    Image,
} from 'lucide-react';

interface GbpStatus {
    status: 'ok' | 'nap_drift' | 'error' | 'not_connected' | 'not_configured';
    connected: boolean;
    accountId?: string;
    locationId?: string | null;
    lastSyncedAt?: string | null;
    napDiff?: Record<string, { site: unknown; gbp: unknown }> | null;
    message?: string;
    photoCount?: number | null;
    lastPhotoDate?: string | null;
    last30DayReviews?: number | null;
    avgRating30Day?: number | null;
}

const STATUS_CONFIG = {
    ok: {
        icon: <CheckCircle className="w-4 h-4" />,
        label: 'In sync',
        cls: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    nap_drift: {
        icon: <AlertTriangle className="w-4 h-4" />,
        label: 'NAP drift detected',
        cls: 'text-amber-600 bg-amber-50 border-amber-200',
    },
    error: {
        icon: <AlertTriangle className="w-4 h-4" />,
        label: 'Sync error',
        cls: 'text-red-600 bg-red-50 border-red-200',
    },
    not_connected: {
        icon: <WifiOff className="w-4 h-4" />,
        label: 'Not connected',
        cls: 'text-[#8FA0B4] bg-[#F5F7FA] border-[#E8E3E1]',
    },
    not_configured: {
        icon: <WifiOff className="w-4 h-4" />,
        label: 'Not configured',
        cls: 'text-[#8FA0B4] bg-[#F5F7FA] border-[#E8E3E1]',
    },
};

export default function GbpIntegrationPanel() {
    const [status, setStatus] = useState<GbpStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [disconnecting, setDisconnecting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/gbp/status');
            const json = (await res.json()) as { success: boolean; data: GbpStatus };
            if (json.success) setStatus(json.data);
        } catch {
            setError('Failed to load GBP status');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleDisconnect = async () => {
        if (!confirm('Disconnect Google Business Profile integration?')) return;
        setDisconnecting(true);
        try {
            await fetch('/api/admin/gbp/disconnect', { method: 'POST' });
            void load();
        } catch {
            setError('Disconnect failed');
        } finally {
            setDisconnecting(false);
        }
    };

    const meta = STATUS_CONFIG[status?.status ?? 'not_configured'];
    const napDiffEntries = status?.napDiff ? Object.entries(status.napDiff) : [];

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-semibold text-[#2D202C]">
                        Google Business Profile
                    </h2>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">
                        OAuth integration and NAP drift detection.
                    </p>
                </div>
                <button
                    onClick={() => void load()}
                    disabled={loading}
                    className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors disabled:opacity-50"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </button>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            {/* Status card */}
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#4285F4]/10 to-[#34A853]/10 flex items-center justify-center">
                            <Globe className="w-5 h-5 text-[#4285F4]" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-[#2D202C]">
                                Google Business Profile
                            </p>
                            <p className="text-xs text-[#8FA0B4]">
                                {status?.accountId
                                    ? `Account: ${status.accountId}`
                                    : 'Set GOOGLE_MY_BUSINESS_ACCOUNT_ID in env to connect'}
                            </p>
                        </div>
                    </div>
                    <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${meta.cls}`}
                    >
                        {meta.icon} {meta.label}
                    </span>
                </div>

                {status?.message && (
                    <div className="rounded-xl border border-[#E8E3E1] bg-[#FAFBFD] px-4 py-3 text-xs text-[#5A6A7E]">
                        {status.message}
                    </div>
                )}

                {status?.lastSyncedAt && (
                    <p className="text-xs text-[#8FA0B4]">
                        Last synced: {new Date(status.lastSyncedAt).toLocaleString('pl-PL')}
                    </p>
                )}

                {/* NAP Diff table */}
                {napDiffEntries.length > 0 && (
                    <div>
                        <p className="text-xs font-semibold text-amber-700 mb-2">
                            NAP Drift Detected
                        </p>
                        <div className="rounded-xl overflow-hidden border border-amber-200">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-amber-50 border-b border-amber-200">
                                        <th className="px-3 py-2 text-left text-[#5A6A7E] font-semibold">
                                            Field
                                        </th>
                                        <th className="px-3 py-2 text-left text-emerald-700 font-semibold">
                                            Site
                                        </th>
                                        <th className="px-3 py-2 text-left text-amber-700 font-semibold">
                                            GBP
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {napDiffEntries.map(([field, diff]) => (
                                        <tr
                                            key={field}
                                            className="border-b border-amber-100 last:border-0"
                                        >
                                            <td className="px-3 py-2 font-medium text-[#2D202C] capitalize">
                                                {field.replace(/_/g, ' ')}
                                            </td>
                                            <td className="px-3 py-2 text-emerald-700">
                                                {String(diff.site ?? '—')}
                                            </td>
                                            <td className="px-3 py-2 text-amber-700">
                                                {String(diff.gbp ?? '—')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Review Velocity */}
                {status?.connected && (
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[#E8E3E1]/60 bg-[#FAFBFD] p-3">
                            <div className="flex items-center gap-1.5 mb-1">
                                <Star className="w-3.5 h-3.5 text-[#CEA277]" />
                                <span className="text-xs font-semibold text-[#2D202C]">
                                    Review Velocity
                                </span>
                            </div>
                            <p className="text-xl font-bold text-[#2D202C]">
                                {status.last30DayReviews != null ? status.last30DayReviews : '—'}
                            </p>
                            <p className="text-xs text-[#8FA0B4] mt-0.5">reviews in last 30 days</p>
                            {status.avgRating30Day != null && (
                                <p className="text-xs text-[#5A6A7E] mt-1">
                                    Avg rating:{' '}
                                    <span className="font-semibold text-[#CEA277]">
                                        {status.avgRating30Day.toFixed(1)} ★
                                    </span>
                                </p>
                            )}
                        </div>
                        <div className="rounded-xl border border-[#E8E3E1]/60 bg-[#FAFBFD] p-3">
                            <div className="flex items-center gap-1.5 mb-1">
                                <Image className="w-3.5 h-3.5 text-[#8FA0B4]" />
                                <span className="text-xs font-semibold text-[#2D202C]">Photos</span>
                            </div>
                            <p className="text-xl font-bold text-[#2D202C]">
                                {status.photoCount != null ? status.photoCount : '—'}
                            </p>
                            <p className="text-xs text-[#8FA0B4] mt-0.5">photos on your profile</p>
                            {status.lastPhotoDate != null && (
                                <p className="text-xs text-[#5A6A7E] mt-1">
                                    Last upload:{' '}
                                    {new Date(status.lastPhotoDate).toLocaleDateString('pl-PL')}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Connection management */}
                <div className="pt-2 border-t border-[#E8E3E1]/60 flex items-center gap-3">
                    {status?.connected ? (
                        <button
                            onClick={() => void handleDisconnect()}
                            disabled={disconnecting}
                            className="px-3.5 py-1.5 rounded-full border border-red-200 text-red-600 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-red-50 transition-colors disabled:opacity-50"
                        >
                            <Unlink className="w-3.5 h-3.5" />
                            {disconnecting ? 'Disconnecting…' : 'Disconnect GBP'}
                        </button>
                    ) : (
                        <div className="text-xs text-[#8FA0B4]">
                            To connect GBP, set{' '}
                            <code className="bg-[#F5F7FA] px-1 rounded">
                                GOOGLE_OAUTH_CLIENT_ID
                            </code>
                            ,{' '}
                            <code className="bg-[#F5F7FA] px-1 rounded">
                                GOOGLE_OAUTH_CLIENT_SECRET
                            </code>
                            , and{' '}
                            <code className="bg-[#F5F7FA] px-1 rounded">
                                GOOGLE_MY_BUSINESS_ACCOUNT_ID
                            </code>{' '}
                            in your environment.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
