import type { AgentPlatformRunHistoryEntry } from '@/domains/agent-platform';

interface StoredRun {
    id: string;
    sessionId: string;
    task: string;
    summary: string;
    createdAt: string;
    metadata: Record<string, string>;
}

interface StoredRunHistoryEntry extends AgentPlatformRunHistoryEntry {
    metadata: Record<string, string>;
}

function tokenize(value: string): string[] {
    return value
        .toLowerCase()
        .split(/[^a-z0-9]+/i)
        .filter((token) => token.length >= 3);
}

class AgentPlatformMemoryStore {
    private runs: StoredRun[] = [];
    private history: StoredRunHistoryEntry[] = [];

    add(run: StoredRun): void {
        this.runs.unshift(run);
        if (this.runs.length > 200) {
            this.runs.length = 200;
        }
    }

    addHistory(entry: StoredRunHistoryEntry): void {
        this.history.unshift(entry);
        if (this.history.length > 100) {
            this.history.length = 100;
        }
    }

    search(query: string): Array<StoredRun & { score: number }> {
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
        return this.history.slice(0, limit).map(({ metadata: _metadata, ...entry }) => entry);
    }

    reset(): void {
        this.runs = [];
        this.history = [];
    }
}

export const agentPlatformMemoryStore = new AgentPlatformMemoryStore();
