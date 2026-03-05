'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    adminApi,
    type MedievalAuditEvent,
    type MedievalAuditFilters,
    type MedievalEntityType,
} from '@/services/adminApi';

const ENTITY_OPTIONS: Array<{ value: MedievalEntityType; label: string }> = [
    { value: 'merchant_caravans', label: 'Merchant Caravans' },
    { value: 'pilgrimage_itineraries', label: 'Pilgrimage Itineraries' },
    { value: 'feudal_waypoints', label: 'Feudal Waypoints' },
    { value: 'trade_routes', label: 'Trade Routes' },
    { value: 'seasonal_hazards', label: 'Seasonal Hazards' },
    { value: 'currency_exchanges', label: 'Currency Exchanges' },
    { value: 'supply_chains', label: 'Supply Chains' },
    { value: 'permit_authorities', label: 'Permit Authorities' },
    { value: 'traveler_manifests', label: 'Traveler Manifests' },
];

const OP_OPTIONS: Array<{ value: '' | 'create' | 'read' | 'update' | 'delete'; label: string }> = [
    { value: '', label: 'All operations' },
    { value: 'create', label: 'Create' },
    { value: 'read', label: 'Read' },
    { value: 'update', label: 'Update' },
    { value: 'delete', label: 'Delete' },
];

function prettyJson(value: unknown): string {
    return JSON.stringify(value, null, 2);
}

function formatDate(value: string | null | undefined): string {
    if (!value) return '—';
    return new Date(value).toLocaleString('pl-PL');
}

export default function MedievalTravelAdminClient() {
    const [entity, setEntity] = useState<MedievalEntityType>('merchant_caravans');
    const [rows, setRows] = useState<Record<string, unknown>[]>([]);
    const [entityLoading, setEntityLoading] = useState(false);
    const [entityQuery, setEntityQuery] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [editJson, setEditJson] = useState('');
    const [createJson, setCreateJson] = useState('{}');

    const [auditEvents, setAuditEvents] = useState<MedievalAuditEvent[]>([]);
    const [auditLoading, setAuditLoading] = useState(false);
    const [auditFilters, setAuditFilters] = useState<MedievalAuditFilters>({
        limit: 100,
        offset: 0,
    });
    const [archiveDays, setArchiveDays] = useState(180);

    const selectedRow = useMemo(
        () => rows.find((row) => Number(row.id) === selectedId) ?? null,
        [rows, selectedId]
    );

    const loadEntityRows = useCallback(async () => {
        setEntityLoading(true);
        try {
            const response = await adminApi.getMedievalEntityList(entity, {
                q: entityQuery || undefined,
                limit: 100,
                offset: 0,
            });
            setRows(response.data ?? []);
        } finally {
            setEntityLoading(false);
        }
    }, [entity, entityQuery]);

    const loadAudit = useCallback(async () => {
        setAuditLoading(true);
        try {
            const response = await adminApi.getMedievalAuditLogs({
                ...auditFilters,
                limit: auditFilters.limit ?? 100,
                offset: auditFilters.offset ?? 0,
            });
            setAuditEvents(response.data ?? []);
        } finally {
            setAuditLoading(false);
        }
    }, [auditFilters]);

    useEffect(() => {
        void loadEntityRows();
    }, [loadEntityRows]);

    useEffect(() => {
        void loadAudit();
    }, [loadAudit]);

    useEffect(() => {
        if (!selectedRow) {
            setEditJson('');
            return;
        }
        setEditJson(prettyJson(selectedRow));
    }, [selectedRow]);

    useEffect(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
        if (!token) return;

        const controller = new AbortController();

        const run = async () => {
            try {
                const response = await fetch('/api/medieval-travel/audit/feed', {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    signal: controller.signal,
                });

                if (!response.ok || !response.body) return;

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let buffer = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });

                    const chunks = buffer.split('\n\n');
                    buffer = chunks.pop() ?? '';

                    for (const chunk of chunks) {
                        const eventLine = chunk
                            .split('\n')
                            .find((line) => line.startsWith('event:'));
                        const dataLine = chunk
                            .split('\n')
                            .find((line) => line.startsWith('data:'));
                        if (!eventLine || !dataLine) continue;

                        const eventName = eventLine.replace('event:', '').trim();
                        if (eventName !== 'audit') continue;

                        try {
                            const parsed = JSON.parse(dataLine.replace('data:', '').trim()) as {
                                events?: MedievalAuditEvent[];
                            };
                            if (parsed.events?.length) {
                                setAuditEvents((prev) => [...parsed.events!, ...prev].slice(0, 300));
                            }
                        } catch {
                            continue;
                        }
                    }
                }
            } catch {
                return;
            }
        };

        void run();
        return () => controller.abort();
    }, []);

    const saveInlineEdit = async () => {
        if (!selectedId) return;
        const parsed = JSON.parse(editJson) as Record<string, unknown>;
        delete parsed.id;
        delete parsed.created_at;
        await adminApi.updateMedievalEntity(entity, selectedId, parsed);
        await loadEntityRows();
        await loadAudit();
    };

    const createRecord = async () => {
        const parsed = JSON.parse(createJson) as Record<string, unknown>;
        await adminApi.createMedievalEntity(entity, parsed);
        setCreateJson('{}');
        await loadEntityRows();
        await loadAudit();
    };

    const deleteSelected = async () => {
        if (!selectedId) return;
        await adminApi.deleteMedievalEntity(entity, selectedId);
        setSelectedId(null);
        await loadEntityRows();
        await loadAudit();
    };

    const archiveAudit = async () => {
        await adminApi.archiveMedievalAudit(archiveDays);
        await loadAudit();
    };

    const exportAudit = async (format: 'csv' | 'pdf') => {
        const response = await adminApi.exportMedievalAudit(format, auditFilters);
        if (!response.data) return;

        const url = window.URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = format === 'pdf' ? 'medieval-travel-audit.pdf' : 'medieval-travel-audit.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    };

    const entityCount = rows.length;
    const diffCount = auditEvents.reduce((sum, event) => sum + event.stateDiff.length, 0);

    return (
        <div className="mx-auto w-full max-w-[1400px] p-6 space-y-6">
            <header className="rounded-2xl border border-[#DDE2E8] bg-white p-5">
                <h1 className="text-2xl font-semibold text-[#2d202c]">Medieval Travel Orchestration Admin</h1>
                <p className="mt-1 text-sm text-slate-600">
                    Operational dashboards for caravans, routes, permits, manifests, and immutable audit governance.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-primary/15 p-3">
                        <div className="text-xs uppercase tracking-wider text-slate-500">Active entity rows</div>
                        <div className="text-2xl font-semibold text-primary">{entityCount}</div>
                    </div>
                    <div className="rounded-xl border border-primary/15 p-3">
                        <div className="text-xs uppercase tracking-wider text-slate-500">Audit events loaded</div>
                        <div className="text-2xl font-semibold text-primary">{auditEvents.length}</div>
                    </div>
                    <div className="rounded-xl border border-primary/15 p-3">
                        <div className="text-xs uppercase tracking-wider text-slate-500">Diff entries</div>
                        <div className="text-2xl font-semibold text-primary">{diffCount}</div>
                    </div>
                </div>
            </header>

            <section className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#DDE2E8] bg-white p-5 space-y-4">
                    <h2 className="text-lg font-semibold text-[#2d202c]">Domain management dashboard</h2>
                    <div className="flex flex-wrap gap-2">
                        {ENTITY_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                className={`rounded-full border px-3 py-1 text-xs ${
                                    entity === option.value
                                        ? 'bg-primary text-white border-primary'
                                        : 'bg-white border-slate-200 text-slate-700'
                                }`}
                                onClick={() => {
                                    setEntity(option.value);
                                    setSelectedId(null);
                                }}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex gap-2">
                        <input
                            value={entityQuery}
                            onChange={(e) => setEntityQuery(e.target.value)}
                            placeholder="Search selected entity"
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                        <button
                            onClick={() => void loadEntityRows()}
                            className="rounded-lg border border-primary/30 px-3 py-2 text-sm text-primary"
                        >
                            Reload
                        </button>
                    </div>

                    <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="p-2 text-left">ID</th>
                                    <th className="p-2 text-left">Snapshot</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr
                                        key={String(row.id)}
                                        className={`cursor-pointer border-t ${
                                            selectedId === Number(row.id) ? 'bg-primary/5' : ''
                                        }`}
                                        onClick={() => setSelectedId(Number(row.id))}
                                    >
                                        <td className="p-2 font-medium">{String(row.id)}</td>
                                        <td className="p-2 text-slate-600 truncate max-w-[360px]">
                                            {prettyJson(row)}
                                        </td>
                                    </tr>
                                ))}
                                {!rows.length && (
                                    <tr>
                                        <td colSpan={2} className="p-3 text-slate-500">
                                            {entityLoading ? 'Loading…' : 'No records found'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="space-y-2">
                        <div className="text-sm font-medium">Inline edit (JSON)</div>
                        <textarea
                            className="h-44 w-full rounded-lg border border-slate-200 p-2 text-xs font-mono"
                            value={editJson}
                            onChange={(e) => setEditJson(e.target.value)}
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={() => void saveInlineEdit()}
                                disabled={!selectedId}
                                className="rounded-lg bg-primary px-3 py-2 text-xs text-white disabled:opacity-50"
                            >
                                Save update
                            </button>
                            <button
                                onClick={() => void deleteSelected()}
                                disabled={!selectedId}
                                className="rounded-lg border border-red-300 px-3 py-2 text-xs text-red-600 disabled:opacity-50"
                            >
                                Delete
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="text-sm font-medium">Create record (JSON)</div>
                        <textarea
                            className="h-28 w-full rounded-lg border border-slate-200 p-2 text-xs font-mono"
                            value={createJson}
                            onChange={(e) => setCreateJson(e.target.value)}
                        />
                        <button
                            onClick={() => void createRecord()}
                            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs text-white"
                        >
                            Insert record
                        </button>
                    </div>
                </div>

                <div className="rounded-2xl border border-[#DDE2E8] bg-white p-5 space-y-4">
                    <h2 className="text-lg font-semibold text-[#2d202c]">Immutable audit log viewer</h2>

                    <div className="grid gap-2 sm:grid-cols-2">
                        <select
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            value={auditFilters.entityType ?? ''}
                            onChange={(e) =>
                                setAuditFilters((prev) => ({
                                    ...prev,
                                    entityType: (e.target.value || undefined) as MedievalEntityType | undefined,
                                }))
                            }
                        >
                            <option value="">All entity types</option>
                            {ENTITY_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <select
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            value={auditFilters.operation ?? ''}
                            onChange={(e) =>
                                setAuditFilters((prev) => ({
                                    ...prev,
                                    operation: (e.target.value || undefined) as
                                        | MedievalAuditFilters['operation']
                                        | undefined,
                                }))
                            }
                        >
                            {OP_OPTIONS.map((option) => (
                                <option key={option.label} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <input
                            type="date"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            onChange={(e) =>
                                setAuditFilters((prev) => ({
                                    ...prev,
                                    from: e.target.value
                                        ? new Date(`${e.target.value}T00:00:00.000Z`).toISOString()
                                        : undefined,
                                }))
                            }
                        />
                        <input
                            type="date"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            onChange={(e) =>
                                setAuditFilters((prev) => ({
                                    ...prev,
                                    to: e.target.value
                                        ? new Date(`${e.target.value}T23:59:59.999Z`).toISOString()
                                        : undefined,
                                }))
                            }
                        />
                        <input
                            placeholder="Filter by user ID"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            onChange={(e) =>
                                setAuditFilters((prev) => ({
                                    ...prev,
                                    userId: e.target.value ? Number(e.target.value) : undefined,
                                }))
                            }
                        />
                        <input
                            placeholder="Search email, role, IP"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            onChange={(e) =>
                                setAuditFilters((prev) => ({
                                    ...prev,
                                    search: e.target.value || undefined,
                                }))
                            }
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => void loadAudit()}
                            className="rounded-lg border border-primary/30 px-3 py-2 text-xs text-primary"
                        >
                            Apply filters
                        </button>
                        <button
                            onClick={() => void exportAudit('csv')}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        >
                            Export CSV
                        </button>
                        <button
                            onClick={() => void exportAudit('pdf')}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        >
                            Export PDF
                        </button>
                        <input
                            type="number"
                            value={archiveDays}
                            min={30}
                            max={3650}
                            onChange={(e) => setArchiveDays(Number(e.target.value || 180))}
                            className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                        />
                        <button
                            onClick={() => void archiveAudit()}
                            className="rounded-lg border border-amber-300 px-3 py-2 text-xs text-amber-700"
                        >
                            Archive old logs
                        </button>
                    </div>

                    <div className="max-h-[640px] space-y-3 overflow-auto rounded-lg border border-slate-200 p-3">
                        {auditLoading && <div className="text-sm text-slate-500">Loading audit log…</div>}
                        {!auditLoading && !auditEvents.length && (
                            <div className="text-sm text-slate-500">No audit records found.</div>
                        )}

                        {auditEvents.map((event) => (
                            <article key={event.id} className="rounded-lg border border-slate-200 p-3">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="rounded-full bg-slate-100 px-2 py-1">#{event.id}</span>
                                    <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">
                                        {event.entityType}
                                    </span>
                                    <span className="rounded-full bg-slate-100 px-2 py-1">{event.operation}</span>
                                    <span className="text-slate-500">Entity ID: {event.entityId}</span>
                                    <span className="text-slate-500">{formatDate(event.occurredAt)}</span>
                                    <span className="text-slate-500">User: {event.actorEmail ?? 'n/a'}</span>
                                </div>

                                <div className="mt-2 text-xs text-slate-700">
                                    <div className="font-medium">Human-readable diff</div>
                                    {!event.stateDiff.length && <div className="text-slate-500">No field delta</div>}
                                    {event.stateDiff.slice(0, 30).map((diff) => (
                                        <div key={`${event.id}:${diff.path}`} className="mt-1 grid grid-cols-[1fr_1fr_1fr] gap-2">
                                            <div className="font-mono text-[11px] text-slate-600">{diff.path}</div>
                                            <div className="rounded bg-red-50 px-2 py-1 font-mono text-[11px] text-red-700">
                                                {String(diff.before ?? '∅')}
                                            </div>
                                            <div className="rounded bg-emerald-50 px-2 py-1 font-mono text-[11px] text-emerald-700">
                                                {String(diff.after ?? '∅')}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
