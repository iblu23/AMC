interface StoredRun {
    id: string;
    sessionId: string;
    task: string;
    summary: string;
    createdAt: string;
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

    add(run: StoredRun): void {
        this.runs.unshift(run);
        if (this.runs.length > 200) {
            this.runs.length = 200;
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

    reset(): void {
        this.runs = [];
    }
}

export const agentPlatformMemoryStore = new AgentPlatformMemoryStore();
