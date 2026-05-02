import fs from 'node:fs';
import path from 'node:path';
import type { AgentPlatformRunHistoryEntry } from '@/domains/agent-platform';
import { sanitizePlainText } from '@/server/validators/security';

export interface StoredRun {
    id: string;
    sessionId: string;
    task: string;
    summary: string;
    createdAt: string;
    metadata: Record<string, string>;
}

export interface StoredRunHistoryEntry extends AgentPlatformRunHistoryEntry {
    metadata: Record<string, string>;
}

interface PersistedAgentMemory {
    schemaVersion: '1.0';
    updatedAt: string;
    runs: StoredRun[];
    history: StoredRunHistoryEntry[];
}

interface AgentPlatformMemoryStoreOptions {
    persistencePath?: string | null;
    persistInTest?: boolean;
}

const MAX_RUNS = 200;
const MAX_HISTORY = 100;
const DEFAULT_MEMORY_PATH = path.join(process.cwd(), 'db', 'agent_platform_memory.json');

function tokenize(value: string): string[] {
    return value
        .toLowerCase()
        .split(/[^a-z0-9]+/i)
        .filter((token) => token.length >= 3);
}

function resolvePersistencePath(options: AgentPlatformMemoryStoreOptions): string | null {
    if (options.persistencePath !== undefined) {
        return options.persistencePath;
    }

    if (process.env.AGENT_PLATFORM_MEMORY_DISABLED === '1') {
        return null;
    }

    if (process.env.NODE_ENV === 'test' && !options.persistInTest) {
        return null;
    }

    return process.env.AGENT_PLATFORM_MEMORY_PATH?.trim() || DEFAULT_MEMORY_PATH;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }
    return value as Record<string, unknown>;
}

function safeString(value: unknown, maxLength: number): string {
    return sanitizePlainText(typeof value === 'string' ? value : String(value ?? ''), maxLength);
}

function sanitizeMetadata(metadata: Record<string, string> | undefined): Record<string, string> {
    if (!metadata) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(metadata)
            .slice(0, 20)
            .map(([key, value]) => [safeString(key, 80), safeString(value, 240)])
            .filter(([key]) => key.length > 0)
    );
}

function sanitizeUnknownMetadata(metadata: unknown): Record<string, string> {
    const record = asRecord(metadata);
    if (!record) {
        return {};
    }

    return sanitizeMetadata(
        Object.fromEntries(
            Object.entries(record).map(([key, value]) => [key, safeString(value, 240)])
        )
    );
}

function normalizeRun(run: StoredRun): StoredRun {
    return {
        id: safeString(run.id, 120),
        sessionId: safeString(run.sessionId, 120),
        task: safeString(run.task, 500),
        summary: safeString(run.summary, 1000),
        createdAt: safeString(run.createdAt, 40),
        metadata: sanitizeMetadata(run.metadata),
    };
}

function normalizeHistoryEntry(entry: StoredRunHistoryEntry): StoredRunHistoryEntry {
    return {
        id: safeString(entry.id, 120),
        sessionId: safeString(entry.sessionId, 120),
        task: safeString(entry.task, 500),
        summary: safeString(entry.summary, 1000),
        inferredDomain: entry.inferredDomain,
        executionMode: entry.executionMode,
        decision: entry.decision,
        humanReviewRequired: Boolean(entry.humanReviewRequired),
        durationMs: Number.isFinite(entry.durationMs) ? entry.durationMs : 0,
        completedAt: safeString(entry.completedAt, 40),
        metadata: sanitizeMetadata(entry.metadata),
    };
}

function parseStoredRun(value: unknown): StoredRun | null {
    const record = asRecord(value);
    if (!record) return null;

    return normalizeRun({
        id: safeString(record.id, 120),
        sessionId: safeString(record.sessionId, 120),
        task: safeString(record.task, 500),
        summary: safeString(record.summary, 1000),
        createdAt: safeString(record.createdAt, 40),
        metadata: sanitizeUnknownMetadata(record.metadata),
    });
}

function parseStoredHistoryEntry(value: unknown): StoredRunHistoryEntry | null {
    const record = asRecord(value);
    if (!record) return null;

    const inferredDomain = record.inferredDomain;
    const executionMode = record.executionMode;
    const decision = record.decision;

    if (
        typeof inferredDomain !== 'string' ||
        typeof executionMode !== 'string' ||
        typeof decision !== 'string'
    ) {
        return null;
    }

    return normalizeHistoryEntry({
        id: safeString(record.id, 120),
        sessionId: safeString(record.sessionId, 120),
        task: safeString(record.task, 500),
        summary: safeString(record.summary, 1000),
        inferredDomain: inferredDomain as StoredRunHistoryEntry['inferredDomain'],
        executionMode: executionMode as StoredRunHistoryEntry['executionMode'],
        decision: decision as StoredRunHistoryEntry['decision'],
        humanReviewRequired: Boolean(record.humanReviewRequired),
        durationMs: typeof record.durationMs === 'number' ? record.durationMs : 0,
        completedAt: safeString(record.completedAt, 40),
        metadata: sanitizeUnknownMetadata(record.metadata),
    });
}

export class AgentPlatformMemoryStore {
    private runs: StoredRun[] = [];
    private history: StoredRunHistoryEntry[] = [];
    private loaded = false;
    private readonly persistencePath: string | null;

    constructor(options: AgentPlatformMemoryStoreOptions = {}) {
        this.persistencePath = resolvePersistencePath(options);
    }

    add(run: StoredRun): void {
        this.ensureLoaded();
        this.runs.unshift(normalizeRun(run));
        this.runs.length = Math.min(this.runs.length, MAX_RUNS);
        this.save();
    }

    addHistory(entry: StoredRunHistoryEntry): void {
        this.ensureLoaded();
        this.history.unshift(normalizeHistoryEntry(entry));
        this.history.length = Math.min(this.history.length, MAX_HISTORY);
        this.save();
    }

    search(query: string): Array<StoredRun & { score: number }> {
        this.ensureLoaded();
        const queryTokens = new Set(tokenize(query));

        return this.runs
            .map((run) => {
                const haystackTokens = tokenize(`${run.task} ${run.summary}`);
                const overlap = haystackTokens.filter((token) => queryTokens.has(token)).length;
                const score = queryTokens.size === 0 ? 0 : overlap / queryTokens.size;
                return { ...run, score };
            })
            .filter((run) => run.score > 0)
            .sort((left, right) => right.score - left.score)
            .slice(0, 5);
    }

    listRecent(limit = 20): AgentPlatformRunHistoryEntry[] {
        this.ensureLoaded();
        return this.history.slice(0, limit).map(({ metadata: _metadata, ...entry }) => entry);
    }

    reset(): void {
        this.ensureLoaded();
        this.runs = [];
        this.history = [];
        this.save();
    }

    private ensureLoaded(): void {
        if (this.loaded) {
            return;
        }

        this.loaded = true;
        if (!this.persistencePath || !fs.existsSync(this.persistencePath)) {
            return;
        }

        try {
            const raw = fs.readFileSync(this.persistencePath, 'utf8');
            const parsed = asRecord(JSON.parse(raw));
            const runs = Array.isArray(parsed?.runs) ? parsed.runs : [];
            const history = Array.isArray(parsed?.history) ? parsed.history : [];

            this.runs = runs.map(parseStoredRun).filter((run): run is StoredRun => Boolean(run));
            this.history = history
                .map(parseStoredHistoryEntry)
                .filter((entry): entry is StoredRunHistoryEntry => Boolean(entry));

            this.runs.length = Math.min(this.runs.length, MAX_RUNS);
            this.history.length = Math.min(this.history.length, MAX_HISTORY);
        } catch {
            this.runs = [];
            this.history = [];
        }
    }

    private save(): void {
        if (!this.persistencePath) {
            return;
        }

        const payload: PersistedAgentMemory = {
            schemaVersion: '1.0',
            updatedAt: new Date().toISOString(),
            runs: this.runs,
            history: this.history,
        };

        try {
            fs.mkdirSync(path.dirname(this.persistencePath), { recursive: true });
            const tempPath = `${this.persistencePath}.tmp`;
            fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf8');
            fs.renameSync(tempPath, this.persistencePath);
        } catch {
            // Memory persistence must never block the orchestration request path.
        }
    }
}

export const agentPlatformMemoryStore = new AgentPlatformMemoryStore();
