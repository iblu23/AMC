import { useCallback, useEffect, useState } from 'react';
import {
    Link2Off,
    FileQuestion,
    RefreshCw,
    CheckCheck,
    Check,
    ChevronDown,
    ChevronUp,
    CalendarDays,
    TrendingDown,
} from 'lucide-react';

import { adminApi } from '@/services/adminApi';
import type {
    LinkHealthResponse,
    LinkIssueRow,
    WeeklyDigestResponse,
    DigestRow,
} from '@/services/adminApi/modules/seo';
import type { PanelProps } from './types';

type IssueFilter = 'all' | 'broken_internal_link' | 'orphan_page';
type View = 'issues' | 'digest';

const ISSUE_LABELS: Record<string, string> = {
    broken_internal_link: 'Broken internal link',
    soft_404: 'Soft 404',
    orphan_page: 'Orphan page',
};

const ENTITY_LABELS: Record<string, string> = {
    procedures: 'Procedures',
    staff: 'Staff',
    news: 'News',
    patient_content: 'Patient Content',
    content_locations: 'Content Locations',
};

function IssueBadge({ type }: { type: string }) {
    const map: Record<string, string> = {
        broken_internal_link: 'bg-[#FDECEC] text-[#A91F1F] border-[#F0C2C2]',
        soft_404: 'bg-[#FFF4E0] text-[#B66E00] border-[#F3DFB1]',
        orphan_page: 'bg-[#F0EFF9] text-[#3D2B8E] border-[#C9C3E8]',
    };
    return (
        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${map[type] ?? 'bg-[#F4F6F8] text-[#5A6A7E] border-[#E2E6EA]'}`}>
            {ISSUE_LABELS[type] ?? type}
        </span>
    );
}

function IssueRow({
    issue,
    canManage,
    onResolve,
}: {
    issue: LinkIssueRow;
    canManage: boolean;
    onResolve: (id: number) => void;
}) {
    const [expanded, setExpanded] = useState(false);
    return (
        <li className="border-b border-[#E2E6EA] last:border-0">
            <div
                className="flex items-start gap-3 px-4 py-3 hover:bg-[#F9FAFB] cursor-pointer"
                onClick={() => setExpanded((x) => !x)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setExpanded((x) => !x)}
                aria-expanded={expanded}
            >
                <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <IssueBadge type={issue.issueType} />
                        <span className="text-xs text-[#5A6A7E]">
                            {ENTITY_LABELS[issue.sourceEntity] ?? issue.sourceEntity}
                        </span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-[#1D1F26] truncate">
                        {issue.sourceTitle ?? `#${issue.sourceId}`}
                    </div>
                    {issue.href ? (
                        <div className="mt-0.5 text-xs text-[#A91F1F] truncate font-mono">{issue.href}</div>
                    ) : null}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-[#8FA0B4]">
                        {new Date(issue.lastSeenAt).toLocaleDateString()}
                    </span>
                    {canManage ? (
                        <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-md border border-[#C6E2C6] bg-[#F4FAF4] px-2 py-1 text-xs font-medium text-[#1D5A1D] hover:bg-[#E8F3E8] transition"
                            onClick={(e) => { e.stopPropagation(); onResolve(issue.id); }}
                            title="Mark as resolved"
                        >
                            <Check className="h-3 w-3" aria-hidden /> Resolve
                        </button>
                    ) : null}
                    {expanded ? (
                        <ChevronUp className="h-4 w-4 text-[#5A6A7E]" aria-hidden />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-[#5A6A7E]" aria-hidden />
                    )}
                </div>
            </div>
            {expanded ? (
                <div className="px-4 pb-3 text-xs text-[#5A6A7E] space-y-1 bg-[#F9FAFB]">
                    {issue.sourceSlug ? <div>Source path: <span className="font-mono text-[#1D1F26]">{issue.sourceSlug}</span></div> : null}
                    <div>First seen: {new Date(issue.firstSeenAt).toLocaleString()}</div>
                    <div>Last scan: {new Date(issue.lastScanAt).toLocaleString()}</div>
                    {issue.httpStatus ? <div>HTTP status: {issue.httpStatus}</div> : null}
                </div>
            ) : null}
        </li>
    );
}

function DigestCard({ digest }: { digest: DigestRow }) {
    return (
        <div className="rounded-xl border border-[#E2E6EA] p-4 space-y-2">
            <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1D1F26]">
                    {new Date(digest.digestPeriodStart).toLocaleDateString()} —{' '}
                    {new Date(digest.digestPeriodEnd).toLocaleDateString()}
                </span>
                <span className="text-xs text-[#8FA0B4]">
                    {digest.triggeredBy === 'manual' ? 'Manual' : 'Scheduled'}
                </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-[#FDF4F4] border border-[#F0C2C2] py-2">
                    <div className="text-lg font-bold text-[#A91F1F]">{digest.brokenLinks}</div>
                    <div className="text-[#5A6A7E]">Broken links</div>
                </div>
                <div className="rounded-lg bg-[#F0EFF9] border border-[#C9C3E8] py-2">
                    <div className="text-lg font-bold text-[#3D2B8E]">{digest.orphanPages}</div>
                    <div className="text-[#5A6A7E]">Orphan pages</div>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E6EA] py-2">
                    <div className="text-lg font-bold text-[#1D1F26]">{digest.newIssues}</div>
                    <div className="text-[#5A6A7E]">New this week</div>
                </div>
            </div>
            {Array.isArray(digest.topAffectedEntities) && digest.topAffectedEntities.length > 0 ? (
                <div className="text-xs text-[#5A6A7E]">
                    Top: {digest.topAffectedEntities.map((e) => `${ENTITY_LABELS[e.entity] ?? e.entity} (${e.count})`).join(', ')}
                </div>
            ) : null}
        </div>
    );
}

export default function LinkHealthPanel({ canManage }: PanelProps) {
    const [view, setView] = useState<View>('issues');
    const [filter, setFilter] = useState<IssueFilter>('all');
    const [health, setHealth] = useState<LinkHealthResponse | null>(null);
    const [digest, setDigest] = useState<WeeklyDigestResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [digestRunning, setDigestRunning] = useState(false);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const fetchHealth = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const opts = filter !== 'all' ? { issueType: filter } : {};
            const r = await adminApi.getLinkHealth({ ...opts, limit: 200 });
            if (r.success && r.data) setHealth(r.data);
        } catch {
            setErrorMsg('Failed to load link health data');
        } finally {
            setLoading(false);
        }
    }, [filter]);

    const fetchDigest = useCallback(async () => {
        setLoading(true);
        try {
            const r = await adminApi.getWeeklyDigest();
            if (r.success && r.data) setDigest(r.data);
        } catch {
            setErrorMsg('Failed to load digest');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (view === 'issues') void fetchHealth();
        else void fetchDigest();
    }, [view, fetchHealth, fetchDigest]);

    const runScan = useCallback(async () => {
        setScanning(true);
        setStatusMsg(null);
        setErrorMsg(null);
        try {
            const r = await adminApi.runLinkScan();
            if (r.success && r.data) {
                setStatusMsg(`Scan complete — ${r.data.newIssues} new, ${r.data.resolvedIssues} resolved (${r.data.durationMs}ms)`);
                await fetchHealth();
            }
        } catch {
            setErrorMsg('Scan failed');
        } finally {
            setScanning(false);
        }
    }, [fetchHealth]);

    const triggerDigest = useCallback(async () => {
        setDigestRunning(true);
        setStatusMsg(null);
        setErrorMsg(null);
        try {
            const r = await adminApi.triggerWeeklyDigest();
            if (r.success) {
                setStatusMsg('Weekly digest generated');
                await fetchDigest();
            }
        } catch {
            setErrorMsg('Digest generation failed');
        } finally {
            setDigestRunning(false);
        }
    }, [fetchDigest]);

    const resolveIssue = useCallback(async (id: number) => {
        try {
            await adminApi.resolveLinkIssue(id);
            setHealth((prev) => prev
                ? { ...prev, issues: prev.issues.filter((i) => i.id !== id) }
                : prev
            );
        } catch {
            setErrorMsg('Failed to resolve issue');
        }
    }, []);

    const summary = health?.summary;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex rounded-lg border border-[#E2E6EA] overflow-hidden">
                    {(['issues', 'digest'] as View[]).map((v) => (
                        <button
                            key={v}
                            type="button"
                            onClick={() => setView(v)}
                            className={`px-4 py-2 text-sm font-medium transition ${
                                view === v
                                    ? 'bg-[#1D5394] text-white'
                                    : 'bg-white text-[#5A6A7E] hover:bg-[#F4F6F8]'
                            }`}
                        >
                            {v === 'issues' ? (
                                <span className="flex items-center gap-1.5"><Link2Off className="h-3.5 w-3.5" aria-hidden /> Issues</span>
                            ) : (
                                <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" aria-hidden /> Weekly Digest</span>
                            )}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    {view === 'issues' ? (
                        <button
                            type="button"
                            onClick={runScan}
                            disabled={scanning}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm text-[#1D1F26] hover:bg-[#F4F6F8] disabled:opacity-50 transition"
                        >
                            <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} aria-hidden />
                            {scanning ? 'Scanning…' : 'Run scan'}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={triggerDigest}
                            disabled={digestRunning}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EA] bg-white px-3 py-1.5 text-sm text-[#1D1F26] hover:bg-[#F4F6F8] disabled:opacity-50 transition"
                        >
                            <TrendingDown className={`h-4 w-4 ${digestRunning ? 'animate-pulse' : ''}`} aria-hidden />
                            {digestRunning ? 'Generating…' : 'Generate digest'}
                        </button>
                    )}
                </div>
            </div>

            {statusMsg ? (
                <div role="status" className="rounded-lg border border-[#C6E2C6] bg-[#E8F3E8] px-4 py-2 text-sm text-[#1D5A1D]">
                    {statusMsg}
                </div>
            ) : null}
            {errorMsg ? (
                <div role="alert" className="rounded-lg border border-[#F0C2C2] bg-[#FDECEC] px-4 py-2 text-sm text-[#7A1515]">
                    {errorMsg}
                </div>
            ) : null}

            {view === 'issues' ? (
                <>
                    {summary ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="rounded-xl border border-[#F0C2C2] bg-[#FDF4F4] p-4">
                                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#A91F1F] tracking-wide">
                                    <Link2Off className="h-3.5 w-3.5" aria-hidden /> Broken links
                                </div>
                                <div className="mt-1 text-2xl font-bold text-[#A91F1F]">{summary.brokenLinks}</div>
                            </div>
                            <div className="rounded-xl border border-[#C9C3E8] bg-[#F0EFF9] p-4">
                                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#3D2B8E] tracking-wide">
                                    <FileQuestion className="h-3.5 w-3.5" aria-hidden /> Orphan pages
                                </div>
                                <div className="mt-1 text-2xl font-bold text-[#3D2B8E]">{summary.orphanPages}</div>
                            </div>
                            <div className="rounded-xl border border-[#E2E6EA] bg-white p-4">
                                <div className="text-xs font-semibold uppercase text-[#5A6A7E] tracking-wide mb-1">By entity</div>
                                {Object.entries(summary.byEntity).length > 0 ? (
                                    <ul className="space-y-0.5 text-xs">
                                        {Object.entries(summary.byEntity).map(([k, v]) => (
                                            <li key={k} className="flex justify-between">
                                                <span className="text-[#5A6A7E]">{ENTITY_LABELS[k] ?? k}</span>
                                                <span className="font-medium text-[#1D1F26]">{v}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <span className="text-xs text-[#8FA0B4]">No issues</span>
                                )}
                            </div>
                        </div>
                    ) : null}

                    <div className="flex items-center gap-2 flex-wrap">
                        {(['all', 'broken_internal_link', 'orphan_page'] as IssueFilter[]).map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setFilter(f)}
                                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                                    filter === f
                                        ? 'border-[#1D5394] bg-[#1D5394] text-white'
                                        : 'border-[#E2E6EA] bg-white text-[#5A6A7E] hover:bg-[#F4F6F8]'
                                }`}
                            >
                                {f === 'all' ? 'All' : ISSUE_LABELS[f]}
                            </button>
                        ))}
                        {canManage && health && health.issues.length > 0 ? (
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        await adminApi.resolveAllLinkIssues();
                                        setHealth((prev) => prev ? { ...prev, issues: [] } : prev);
                                        setStatusMsg('All issues marked resolved');
                                    } catch {
                                        setErrorMsg('Failed to resolve all');
                                    }
                                }}
                                className="ml-auto inline-flex items-center gap-1 rounded-md border border-[#C6E2C6] bg-[#F4FAF4] px-3 py-1 text-xs font-medium text-[#1D5A1D] hover:bg-[#E8F3E8] transition"
                            >
                                <CheckCheck className="h-3 w-3" aria-hidden /> Resolve all
                            </button>
                        ) : null}
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                        </div>
                    ) : health && health.issues.length > 0 ? (
                        <ul className="rounded-xl border border-[#E2E6EA] overflow-hidden bg-white divide-y divide-[#E2E6EA]">
                            {health.issues.map((issue) => (
                                <IssueRow
                                    key={issue.id}
                                    issue={issue}
                                    canManage={canManage}
                                    onResolve={resolveIssue}
                                />
                            ))}
                        </ul>
                    ) : !loading ? (
                        <div className="flex flex-col items-center py-12 text-[#5A6A7E]">
                            <CheckCheck className="h-10 w-10 mb-3 text-[#2A7D2A]" aria-hidden />
                            <p className="text-sm font-medium">No open issues</p>
                            <p className="text-xs mt-1">Run a scan to check for broken links and orphan pages.</p>
                        </div>
                    ) : null}
                </>
            ) : (
                <>
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                        </div>
                    ) : digest ? (
                        <div className="space-y-5">
                            <div className="rounded-xl border border-[#E2E6EA] bg-[#F4F6F8] p-4 space-y-3">
                                <h4 className="text-sm font-semibold text-[#1D1F26]">Current week snapshot</h4>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                                    {[
                                        { label: 'Open issues', value: digest.current.total, tone: 'critical' },
                                        { label: 'New this week', value: digest.current.newCount, tone: 'warning' },
                                        { label: 'Resolved', value: digest.current.resolvedCount, tone: 'positive' },
                                        { label: 'Orphan pages', value: digest.current.orphanPages, tone: 'neutral' },
                                    ].map(({ label, value, tone }) => {
                                        const colors: Record<string, string> = {
                                            critical: 'border-[#F0C2C2] bg-[#FDF4F4] text-[#A91F1F]',
                                            warning: 'border-[#F3DFB1] bg-[#FFF9EF] text-[#7A5100]',
                                            positive: 'border-[#C6E2C6] bg-[#F4FAF4] text-[#1D5A1D]',
                                            neutral: 'border-[#E2E6EA] bg-white text-[#1D1F26]',
                                        };
                                        return (
                                            <div key={label} className={`rounded-lg border p-3 ${colors[tone]}`}>
                                                <div className="text-xl font-bold">{value}</div>
                                                <div className="opacity-75 mt-0.5">{label}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {digest.history.length > 0 ? (
                                <div>
                                    <h4 className="text-sm font-semibold text-[#1D1F26] mb-3">Digest history</h4>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {digest.history.map((d) => (
                                            <DigestCard key={d.id} digest={d} />
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-[#5A6A7E]">
                                    No digest history yet. Generate your first weekly digest above.
                                </p>
                            )}
                        </div>
                    ) : null}
                </>
            )}
        </div>
    );
}
