'use client';

import { useState, useEffect, useCallback } from 'react';
import { Save, RefreshCw, Star, Mail, ToggleLeft, ToggleRight, AlertCircle, CheckCircle } from 'lucide-react';

interface ReviewConfig {
    id: number;
    isEnabled: number;
    delayDays: number;
    gbpReviewLink: string | null;
    emailSubject: string;
    emailTemplateHtml: string | null;
    emailTemplateText: string | null;
    requireGdprMarketing: number;
    maxRequestsPerPatient: number;
}

interface ReviewRequest {
    id: number;
    channel: string;
    status: string;
    gdprConsentConfirmed: number;
    sentAt: string | null;
    createdAt: string;
}

interface ReviewStats { total: number }

export default function ReviewAutomationPanel() {
    const [recent, setRecent] = useState<ReviewRequest[]>([]);
    const [stats, setStats] = useState<ReviewStats>({ total: 0 });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const [form, setForm] = useState({
        isEnabled: false,
        delayDays: 7,
        gbpReviewLink: '',
        emailSubject: 'Jak oceniasz wizytę w AMC?',
        emailTemplateText: '',
        requireGdprMarketing: true,
        maxRequestsPerPatient: 1,
    });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/review-automation');
            const json = await res.json() as { success: boolean; data: { config: ReviewConfig | null; recentRequests: ReviewRequest[]; stats: ReviewStats } };
            if (json.success && json.data) {
                const { config: c, recentRequests, stats: s } = json.data;
                setRecent(recentRequests);
                setStats(s);
                if (c) {
                    setForm({
                        isEnabled: c.isEnabled === 1,
                        delayDays: c.delayDays,
                        gbpReviewLink: c.gbpReviewLink ?? '',
                        emailSubject: c.emailSubject,
                        emailTemplateText: c.emailTemplateText ?? '',
                        requireGdprMarketing: c.requireGdprMarketing === 1,
                        maxRequestsPerPatient: c.maxRequestsPerPatient,
                    });
                }
            }
        } catch { setError('Failed to load review automation config'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { void load(); }, [load]);

    const handleSave = async () => {
        setSaving(true);
        setError(null);
        setSuccessMsg(null);
        try {
            const res = await fetch('/api/admin/review-automation', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    isEnabled: form.isEnabled,
                    delayDays: form.delayDays,
                    gbpReviewLink: form.gbpReviewLink || null,
                    emailSubject: form.emailSubject,
                    emailTemplateText: form.emailTemplateText || null,
                    requireGdprMarketing: form.requireGdprMarketing,
                    maxRequestsPerPatient: form.maxRequestsPerPatient,
                }),
            });
            const json = await res.json() as { success: boolean };
            if (!json.success) throw new Error('Save failed');
            setSuccessMsg('Review automation settings saved.');
            void load();
        } catch (err) { setError(err instanceof Error ? err.message : 'Save failed'); }
        finally { setSaving(false); }
    };

    const statusCls = (s: string) => ({
        pending: 'text-[#8FA0B4] bg-[#F5F7FA]',
        sent: 'text-blue-600 bg-blue-50',
        opened: 'text-amber-600 bg-amber-50',
        completed: 'text-emerald-600 bg-emerald-50',
        opted_out: 'text-red-500 bg-red-50',
    }[s] ?? 'text-[#8FA0B4] bg-[#F5F7FA]');

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-semibold text-[#2D202C]">Review Automation</h2>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">GDPR-safe post-visit review request workflow.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => void load()} disabled={loading} className="px-3 py-1.5 rounded-full border border-[#E8E3E1] bg-white text-xs text-[#5A6A7E] inline-flex items-center gap-1.5 hover:bg-[#F5F0EE] transition-colors disabled:opacity-50">
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Reload
                    </button>
                    <button onClick={() => void handleSave()} disabled={saving} className="px-4 py-1.5 rounded-full bg-[#2D202C] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#4A3548] transition-colors disabled:opacity-50">
                        <Save className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Save'}
                    </button>
                </div>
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

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-white p-3 text-center">
                    <p className="text-xl font-bold text-[#2D202C]">{stats.total}</p>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">Total Requests</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-white p-3 text-center">
                    <p className="text-xl font-bold text-emerald-600">{recent.filter((r) => r.status === 'completed').length}</p>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">Completed (recent)</p>
                </div>
                <div className="rounded-xl border border-[#E8E3E1]/60 bg-white p-3 text-center">
                    <p className="text-xl font-bold text-blue-600">{recent.filter((r) => r.status === 'sent').length}</p>
                    <p className="text-xs text-[#8FA0B4] mt-0.5">Sent (recent)</p>
                </div>
            </div>

            {/* Config form */}
            <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white p-5 space-y-5">
                {/* Enable toggle */}
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-[#2D202C]">Review Requests Enabled</p>
                        <p className="text-xs text-[#8FA0B4]">When enabled, requests are queued after booking completion.</p>
                    </div>
                    <button
                        onClick={() => setForm((p) => ({ ...p, isEnabled: !p.isEnabled }))}
                        className="text-[#CEA277] hover:opacity-80 transition-opacity"
                    >
                        {form.isEnabled
                            ? <ToggleRight className="w-7 h-7" />
                            : <ToggleLeft className="w-7 h-7 text-[#8FA0B4]" />}
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Delay after procedure (days)</label>
                        <input
                            type="number"
                            min={0}
                            max={90}
                            value={form.delayDays}
                            onChange={(e) => setForm((p) => ({ ...p, delayDays: parseInt(e.target.value) || 7 }))}
                            className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Max requests per patient</label>
                        <input
                            type="number"
                            min={1}
                            max={10}
                            value={form.maxRequestsPerPatient}
                            onChange={(e) => setForm((p) => ({ ...p, maxRequestsPerPatient: parseInt(e.target.value) || 1 }))}
                            className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">GBP Review Link</label>
                        <input
                            type="url"
                            value={form.gbpReviewLink}
                            onChange={(e) => setForm((p) => ({ ...p, gbpReviewLink: e.target.value }))}
                            placeholder="https://g.page/r/…/review"
                            className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Email Subject</label>
                        <input
                            value={form.emailSubject}
                            onChange={(e) => setForm((p) => ({ ...p, emailSubject: e.target.value }))}
                            className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">Email Template (plain text)</label>
                        <textarea
                            value={form.emailTemplateText}
                            onChange={(e) => setForm((p) => ({ ...p, emailTemplateText: e.target.value }))}
                            rows={5}
                            placeholder="Dear patient, thank you for your visit…&#10;&#10;Please leave a review: {review_link}&#10;&#10;To unsubscribe: {unsubscribe_link}"
                            className="w-full rounded-lg border border-[#E8E3E1] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#CEA277]/40"
                        />
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            Tokens: <code className="bg-[#F5F7FA] px-1 rounded">{'{review_link}'}</code>{' '}
                            <code className="bg-[#F5F7FA] px-1 rounded">{'{unsubscribe_link}'}</code>
                        </p>
                    </div>
                </div>

                {/* GDPR guard notice */}
                <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                    <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-700">
                        Review requests are only sent when <strong>GDPR marketing consent</strong> is confirmed on the booking.
                        Patient email is stored as a SHA-256 hash — no raw PII is retained.
                    </p>
                </div>
            </div>

            {/* Recent requests */}
            {recent.length > 0 && (
                <div className="rounded-2xl border border-[#E8E3E1]/60 bg-white overflow-hidden">
                    <div className="px-5 py-3 border-b border-[#E8E3E1] flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#CEA277]" />
                        <span className="text-xs font-semibold text-[#2D202C]">Recent Requests</span>
                    </div>
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-[#FAFBFD] border-b border-[#E8E3E1]">
                                <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">ID</th>
                                <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Channel</th>
                                <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Status</th>
                                <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">GDPR</th>
                                <th className="px-4 py-2.5 text-left text-[#8FA0B4] font-semibold uppercase tracking-wide">Created</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recent.map((r) => (
                                <tr key={r.id} className="border-b border-[#E8E3E1]/60 last:border-0">
                                    <td className="px-4 py-2.5 text-[#5A6A7E]">#{r.id}</td>
                                    <td className="px-4 py-2.5 capitalize text-[#5A6A7E]">{r.channel}</td>
                                    <td className="px-4 py-2.5">
                                        <span className={`px-2 py-0.5 rounded-full font-medium capitalize ${statusCls(r.status)}`}>{r.status}</span>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        {r.gdprConsentConfirmed ? (
                                            <Star className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                            <span className="text-red-400">✗</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2.5 text-[#8FA0B4]">
                                        {new Date(r.createdAt).toLocaleDateString('pl-PL')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
