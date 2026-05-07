'use client';

import { useState, useEffect, useCallback } from 'react';
import { CalendarDays, RefreshCw, Clock, AlertCircle, CheckCircle } from 'lucide-react';

interface ScheduledItem {
    id: number;
    entityType: string;
    entityId: number;
    locationId: number;
    canonicalUrl: string | null;
    isPublished: number;
    scheduledPublishAt: string | null;
    autoExpireAt: string | null;
}

interface ScheduleApiResponse {
    success: boolean;
    data: ScheduledItem[];
    meta?: { total: number };
}

export default function GeoSchedulingPanel() {
    const [items, setItems] = useState<ScheduledItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [dates, setDates] = useState<Record<number, { scheduledPublishAt: string; autoExpireAt: string }>>({});

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/content-locations?limit=200&showDeleted=false&published=false');
            const json = await res.json() as ScheduleApiResponse;
            if (json.success) {
                setItems(json.data);
                const initialDates: typeof dates = {};
                for (const item of json.data) {
                    initialDates[item.id] = {
                        scheduledPublishAt: item.scheduledPublishAt
                            ? item.scheduledPublishAt.slice(0, 16)
                            : '',
                        autoExpireAt: item.autoExpireAt
                            ? item.autoExpireAt.slice(0, 16)
                            : '',
                    };
                }
                setDates(initialDates);
            }
        } catch {
            setError('Failed to load content locations');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    const handleSaveSchedule = async (id: number) => {
        setSaving(id);
        setError(null);
        setSuccessMsg(null);
        const d = dates[id];
        try {
            const res = await fetch(`/api/content-locations/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    scheduledPublishAt: d?.scheduledPublishAt || null,
                    autoExpireAt: d?.autoExpireAt || null,
                }),
            });
            const json = await res.json() as { success: boolean; error?: unknown };
            if (!json.success) throw new Error(String(json.error));
            setSuccessMsg(`Schedule saved for item #${id}`);
            void load();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Save failed');
        } finally {
            setSaving(null);
        }
    };

    const setDate = (id: number, field: 'scheduledPublishAt' | 'autoExpireAt', val: string) => {
        setDates((prev) => ({ ...prev, [id]: { ...prev[id], [field]: val } }));
    };

    const upcoming = items.filter(
        (i) => i.scheduledPublishAt && new Date(i.scheduledPublishAt) > new Date()
    ).sort((a, b) =>
        new Date(a.scheduledPublishAt!).getTime() - new Date(b.scheduledPublishAt!).getTime()
    );

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-semibold text-[#2D202C]">Geo Scheduling</h2>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">
                        Schedule publication and expiry for local SEO pages.
                        The cron at <code className="bg-[#F5F7FA] px-1 rounded text-[10px]">/api/cron/publish-scheduled-content</code> applies changes automatically.
                    </p>
                </div>
                <button onClick={() => void load()} disabled={loading} className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors disabled:opacity-50">
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Reload
                </button>
            </div>

            {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />{error}
                </div>
            )}
            {successMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    <CheckCircle className="w-4 h-4 shrink-0" />{successMsg}
                </div>
            )}

            {/* Upcoming publishes */}
            {upcoming.length > 0 && (
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                    <div className="px-5 py-3 border-b border-[#E8E3E1] flex items-center gap-2">
                        <CalendarDays className="w-4 h-4 text-[#CEA277]" />
                        <span className="text-xs font-semibold text-[#2D202C]">Upcoming Scheduled Publishes</span>
                        <span className="ml-auto text-xs text-[#8FA0B4]">{upcoming.length} items</span>
                    </div>
                    <div className="divide-y divide-[#E8E3E1]/60">
                        {upcoming.slice(0, 10).map((item) => (
                            <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-xs font-medium text-[#2D202C] truncate">
                                        {item.canonicalUrl ?? `#${item.id} (${item.entityType})`}
                                    </p>
                                    <p className="text-xs text-[#8FA0B4]">
                                        Publishes {new Date(item.scheduledPublishAt!).toLocaleString('pl-PL')}
                                    </p>
                                </div>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200 shrink-0">Scheduled</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* All items schedule editor */}
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                <div className="px-5 py-3 border-b border-[#E8E3E1] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#CEA277]" />
                    <span className="text-xs font-semibold text-[#2D202C]">Unpublished Pages</span>
                    <span className="ml-auto text-xs text-[#8FA0B4]">{items.length} pages</span>
                </div>

                {loading ? (
                    <div className="py-8 text-center text-sm text-[#8FA0B4]">
                        <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />Loading…
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-8 text-center text-sm text-[#8FA0B4]">No unpublished pages found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-[#FAFBFD] border-b border-[#E8E3E1]">
                                    <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Page</th>
                                    <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Type</th>
                                    <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Publish At</th>
                                    <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Expire At</th>
                                    <th className="px-4 py-2.5 text-right text-[#8FA0B4] font-semibold uppercase tracking-wide">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id} className="border-b border-[#E8E3E1]/60 last:border-0 hover:bg-[#FAFBFD] transition-colors">
                                        <td className="px-4 py-3 text-[#2D202C] font-medium max-w-xs truncate">
                                            {item.canonicalUrl ? (
                                                <span title={item.canonicalUrl}>
                                                    {item.canonicalUrl.split('/').slice(-2).join('/')}
                                                </span>
                                            ) : `#${item.id}`}
                                        </td>
                                        <td className="px-4 py-3 text-[#5A6A7E] capitalize">{item.entityType}</td>
                                        <td className="px-4 py-3">
                                            <input
                                                type="datetime-local"
                                                value={dates[item.id]?.scheduledPublishAt ?? ''}
                                                onChange={(e) => setDate(item.id, 'scheduledPublishAt', e.target.value)}
                                                className="rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#CEA277]/40 bg-white"
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <input
                                                type="datetime-local"
                                                value={dates[item.id]?.autoExpireAt ?? ''}
                                                onChange={(e) => setDate(item.id, 'autoExpireAt', e.target.value)}
                                                className="rounded border border-[#E8E3E1] px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#CEA277]/40 bg-white"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                onClick={() => void handleSaveSchedule(item.id)}
                                                disabled={saving === item.id}
                                                className="px-3 py-1 rounded-full bg-[#2D202C] text-white text-xs font-medium hover:bg-[#4A3548] transition-colors disabled:opacity-50"
                                            >
                                                {saving === item.id ? 'Saving…' : 'Save'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
