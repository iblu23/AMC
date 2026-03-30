import { log } from '@/lib/logger';
import {
    sanitizeMultilineText,
    sanitizePlainText,
    sanitizeSafeUrl,
} from '@/server/validators/security';
import type {
    ActionExecutionResult,
    AgentTaskRequest,
    AgentTaskResult,
    ExecutionMode,
    ExecutionResult,
    IntegrationStatus,
    KnowledgeRetrievalResult,
    ResearcherResult,
    ReviewResult,
    SourceInput,
    StructuredAgentMessage,
    TaskDomain,
    TaskPlan,
    SourceValidation,
} from '@/domains/agent-platform';
import {
    AGENT_DEFINITIONS,
    getAgentPlatformEnvironment,
    getIntegrationStatusByName,
} from './catalog';
import { generatePlannerNarrative, generateReviewNarrative } from './llmClient';
import { agentPlatformMemoryStore } from './memoryStore';

interface RuntimeMetrics {
    runCount: number;
    approvedRuns: number;
    rejectedRuns: number;
    totalDurationMs: number;
}

const runtimeMetrics: RuntimeMetrics = {
    runCount: 0,
    approvedRuns: 0,
    rejectedRuns: 0,
    totalDurationMs: 0,
};

const AUTHORITATIVE_SOURCES_BY_DOMAIN: Record<TaskDomain, SourceInput[]> = {
    marketing: [
        {
            title: 'Google Search Central',
            url: 'https://developers.google.com/search',
            type: 'official_doc',
        },
        {
            title: 'Google Ads Help',
            url: 'https://support.google.com/google-ads',
            type: 'official_doc',
        },
        {
            title: 'Meta Business Help Center',
            url: 'https://www.facebook.com/business/help',
            type: 'official_doc',
        },
    ],
    automation: [
        { title: 'n8n Docs', url: 'https://docs.n8n.io/', type: 'official_doc' },
        {
            title: 'Zapier Platform Docs',
            url: 'https://platform.zapier.com/docs',
            type: 'official_doc',
        },
        { title: 'Make Help Center', url: 'https://www.make.com/en/help', type: 'official_doc' },
    ],
    rag: [
        { title: 'Pinecone Docs', url: 'https://docs.pinecone.io/', type: 'official_doc' },
        {
            title: 'Weaviate Docs',
            url: 'https://weaviate.io/developers/weaviate',
            type: 'official_doc',
        },
        { title: 'LlamaIndex Docs', url: 'https://docs.llamaindex.ai/', type: 'official_doc' },
    ],
    data: [
        {
            title: 'Prometheus Docs',
            url: 'https://prometheus.io/docs/introduction/overview/',
            type: 'official_doc',
        },
        { title: 'Grafana Docs', url: 'https://grafana.com/docs/', type: 'official_doc' },
        {
            title: 'Google Workspace Developers',
            url: 'https://developers.google.com/workspace',
            type: 'official_doc',
        },
    ],
    general: [
        {
            title: 'OpenAI Platform Docs',
            url: 'https://platform.openai.com/docs',
            type: 'official_doc',
        },
        { title: 'Anthropic Docs', url: 'https://docs.anthropic.com/', type: 'official_doc' },
        {
            title: 'Playwright Docs',
            url: 'https://playwright.dev/docs/intro',
            type: 'official_doc',
        },
    ],
};

const AUTHORITATIVE_HOST_SUFFIXES = [
    'openai.com',
    'anthropic.com',
    'mistral.ai',
    'huggingface.co',
    'docs.pinecone.io',
    'weaviate.io',
    'docs.llamaindex.ai',
    'docs.n8n.io',
    'zapier.com',
    'make.com',
    'playwright.dev',
    'pptr.dev',
    'selenium.dev',
    'developers.google.com',
    'support.google.com',
    'api.slack.com',
    'developers.notion.com',
    'prometheus.io',
    'grafana.com',
    'docs.stripe.com',
];

function createMessage(
    from: StructuredAgentMessage['from'],
    to: StructuredAgentMessage['to'],
    type: string,
    status: StructuredAgentMessage['status'],
    summary: string,
    payload?: Record<string, unknown>
): StructuredAgentMessage {
    return {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        from,
        to,
        type,
        status,
        summary,
        payload,
    };
}

function inferDomain(input: AgentTaskRequest): TaskDomain {
    if (input.domain) {
        return input.domain;
    }

    const haystack = `${input.task} ${input.objective ?? ''}`.toLowerCase();

    if (/rag|vector|retriev|knowledge|embedding/.test(haystack)) return 'rag';
    if (/automation|workflow|webhook|zapier|n8n|make|flowhunt|workbeaver/.test(haystack)) {
        return 'automation';
    }
    if (/dashboard|analytics|metrics|excel|report|data|forecast/.test(haystack)) return 'data';
    if (/marketing|campaign|cta|landing page|seo|ad copy|funnel/.test(haystack)) return 'marketing';
    return 'general';
}

export function planAgentTask(input: AgentTaskRequest): TaskPlan {
    const inferredDomain = inferDomain(input);
    const summary = sanitizePlainText(input.task, 280);
    const highValueFocus = [
        'Reuse prior context before new queries',
        'Prioritize steps that unblock execution and approval',
        'Parallelize knowledge retrieval and source validation where safe',
    ];

    return {
        inferredDomain,
        summary,
        highValueFocus,
        steps: [
            {
                id: 'step-intake',
                title: 'Intake and graph planning',
                description: 'Decompose the task into an executable workflow graph with ownership.',
                assignedTo: 'planner',
                dependsOn: [],
                status: 'completed',
            },
            {
                id: 'step-knowledge',
                title: 'Retrieve reusable context',
                description: 'Load memory and vector-sync targets relevant to the task.',
                assignedTo: 'knowledge',
                dependsOn: ['step-intake'],
                status: 'ready',
            },
            {
                id: 'step-research',
                title: 'Validate sources',
                description: 'Check sources for authority, recency, and protocol safety.',
                assignedTo: 'researcher',
                dependsOn: ['step-intake'],
                status: 'ready',
            },
            {
                id: 'step-execution',
                title:
                    input.executionMode === 'execute'
                        ? 'Execute approved actions'
                        : 'Prepare execution package',
                description:
                    input.executionMode === 'execute'
                        ? 'Dispatch allow-listed automation, API, and browser actions.'
                        : 'Prepare execution payloads without external side effects.',
                assignedTo: 'executor',
                dependsOn: ['step-knowledge', 'step-research'],
                status: 'pending',
            },
            {
                id: 'step-review',
                title: 'Audit outputs',
                description:
                    'Approve or reject the run based on quality, safety, and completeness.',
                assignedTo: 'reviewer',
                dependsOn: ['step-execution'],
                status: 'pending',
            },
            {
                id: 'step-memory',
                title: 'Persist session memory',
                description: 'Store structured messages, summaries, and vector sync payloads.',
                assignedTo: 'memory',
                dependsOn: ['step-review'],
                status: 'pending',
            },
            {
                id: 'step-monitor',
                title: 'Record telemetry',
                description: 'Update latency, approval, and anomaly metrics.',
                assignedTo: 'monitor',
                dependsOn: ['step-memory'],
                status: 'pending',
            },
        ],
    };
}

function isAuthoritativeHost(url: string): boolean {
    try {
        const hostname = new URL(url).hostname.toLowerCase();
        return AUTHORITATIVE_HOST_SUFFIXES.some(
            (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`)
        );
    } catch {
        return false;
    }
}

function isFreshSource(retrievedAt?: string): boolean {
    if (!retrievedAt) return false;
    const parsed = new Date(retrievedAt);
    if (Number.isNaN(parsed.getTime())) return false;
    const ageMs = Date.now() - parsed.getTime();
    return ageMs <= 1000 * 60 * 60 * 24 * 180;
}

function validateSources(input: AgentTaskRequest, inferredDomain: TaskDomain): ResearcherResult {
    const validations: SourceValidation[] = (input.sourceInputs ?? []).map((source) => {
        const authoritative = source.url.startsWith('https://') && isAuthoritativeHost(source.url);
        const fresh = isFreshSource(source.retrievedAt);
        const reasons: string[] = [];

        if (!source.url.startsWith('https://')) {
            reasons.push('Only HTTPS sources are accepted.');
        }
        if (!authoritative) {
            reasons.push('Source host is not in the authoritative allow-list.');
        }
        if (!fresh) {
            reasons.push('Source has no recent retrieval timestamp.');
        }

        const status: SourceValidation['status'] = authoritative
            ? fresh
                ? 'validated'
                : 'needs_review'
            : 'rejected';

        const validation: SourceValidation = {
            source: { ...source, url: sanitizeSafeUrl(source.url) },
            authoritative,
            fresh,
            status,
            reasons,
        };

        return validation;
    });

    const warnings: string[] = [];
    if (validations.length === 0) {
        warnings.push(
            'No external sources were supplied. The run uses internal rules and connector metadata only.'
        );
    }

    return {
        validations,
        recommendedSources: AUTHORITATIVE_SOURCES_BY_DOMAIN[inferredDomain],
        warnings,
    };
}

function retrieveKnowledge(input: AgentTaskRequest): KnowledgeRetrievalResult {
    const platform = getAgentPlatformEnvironment();
    const matches = agentPlatformMemoryStore.search(input.task).map((run) => ({
        id: run.id,
        sessionId: run.sessionId,
        score: run.score,
        summary: run.summary,
        createdAt: run.createdAt,
    }));

    return {
        matchedMemories: matches,
        vectorTargets: platform.integrations.filter(
            (integration) => integration.category === 'vector_db'
        ),
        notes:
            matches.length > 0
                ? ['Prior memory was reused to reduce duplicate work.']
                : ['No prior memory matched this task.'],
    };
}

async function postToConnector(
    integration: IntegrationStatus,
    body: Record<string, unknown>,
    timeoutMs: number
): Promise<{
    status: 'completed' | 'failed';
    detail: string;
    latencyMs?: number;
    responseCode?: number;
}> {
    if (!integration.endpoint) {
        return { status: 'failed', detail: 'Connector endpoint is missing.' };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = performance.now();

    try {
        const response = await fetch(integration.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
            signal: controller.signal,
        });

        return {
            status: response.ok ? 'completed' : 'failed',
            detail: response.ok
                ? 'Connector accepted the payload.'
                : `Connector returned ${response.status}.`,
            latencyMs: Math.round(performance.now() - startedAt),
            responseCode: response.status,
        };
    } catch (error) {
        return {
            status: 'failed',
            detail: error instanceof Error ? error.message : 'Connector request failed.',
            latencyMs: Math.round(performance.now() - startedAt),
        };
    } finally {
        clearTimeout(timeout);
    }
}

async function executeActions(
    input: AgentTaskRequest,
    sessionId: string
): Promise<ExecutionResult> {
    const environment = getAgentPlatformEnvironment();
    const mode: ExecutionMode = input.executionMode ?? 'plan_only';

    if (mode !== 'execute' || !input.automationActions?.length) {
        return {
            mode,
            actions: [],
            summary:
                mode === 'execute'
                    ? 'No actions were supplied for execution.'
                    : 'Execution skipped in plan-only mode.',
        };
    }

    const results: ActionExecutionResult[] = [];

    for (const action of input.automationActions) {
        const integration = getIntegrationStatusByName(environment.integrations, action.provider);

        if (!integration || !integration.configured) {
            const skippedResult: ActionExecutionResult = {
                id: action.id ?? crypto.randomUUID(),
                provider: action.provider,
                operation: action.operation,
                status: 'skipped',
                detail: 'Provider connector is not configured.',
            };
            results.push(skippedResult);
            continue;
        }

        const connectorResult = await postToConnector(
            integration,
            {
                sessionId,
                operation: sanitizePlainText(action.operation, 160),
                actionType: action.type,
                payload: action.payload ?? {},
                metadata: input.metadata ?? {},
            },
            action.timeoutMs ?? 15000
        );

        const status: ActionExecutionResult['status'] = connectorResult.status;

        const actionResult: ActionExecutionResult = {
            id: action.id ?? crypto.randomUUID(),
            provider: action.provider,
            operation: action.operation,
            status,
            detail: connectorResult.detail,
            latencyMs: connectorResult.latencyMs,
            responseCode: connectorResult.responseCode,
        };
        results.push(actionResult);
    }

    const completed = results.filter((result) => result.status === 'completed').length;
    return {
        mode,
        actions: results,
        summary: `Executed ${completed} of ${results.length} registered actions.`,
    };
}

function reviewRun(
    input: AgentTaskRequest,
    research: ResearcherResult,
    execution: ExecutionResult
): ReviewResult {
    const findings: string[] = [];
    const hasInvalidSource = research.validations.some(
        (validation) => validation.status === 'rejected'
    );
    const hasExecutionFailure = execution.actions.some(
        (action) => action.status === 'failed' || action.status === 'skipped'
    );
    const humanReviewRequired =
        Boolean(input.requireHumanReview) ||
        Boolean(input.automationActions?.some((action) => action.requireApproval));

    if (input.strictSourceValidation && research.validations.length === 0) {
        findings.push('Strict source validation was requested, but no sources were supplied.');
    }

    if (hasInvalidSource) {
        findings.push('One or more sources were rejected during validation.');
    }

    if ((input.executionMode ?? 'plan_only') === 'execute' && hasExecutionFailure) {
        findings.push('One or more execution actions did not complete successfully.');
    }

    if (humanReviewRequired) {
        findings.push(
            'Human review is required before external publication or irreversible execution.'
        );
    }

    return {
        decision: findings.some((finding) => !finding.startsWith('Human review'))
            ? 'needs_revision'
            : 'approved',
        approvedBy: 'reviewer',
        humanReviewRequired,
        findings,
    };
}

async function syncMemory(
    sessionId: string,
    input: AgentTaskRequest,
    summary: string,
    messages: StructuredAgentMessage[]
): Promise<AgentTaskResult['memory']> {
    const environment = getAgentPlatformEnvironment();
    const vectorTargets = environment.integrations.filter(
        (integration) => integration.category === 'vector_db' && integration.configured
    );

    agentPlatformMemoryStore.add({
        id: crypto.randomUUID(),
        sessionId,
        task: input.task,
        summary,
        createdAt: new Date().toISOString(),
        metadata: input.metadata ?? {},
    });

    const vectorSync: ActionExecutionResult[] = [];

    for (const target of vectorTargets) {
        const result = await postToConnector(
            target,
            {
                sessionId,
                task: sanitizeMultilineText(input.task, 1000),
                summary,
                metadata: input.metadata ?? {},
                messages,
            },
            10000
        );

        const vectorSyncResult: ActionExecutionResult = {
            id: crypto.randomUUID(),
            provider: target.name,
            operation: 'vector_sync',
            status: result.status,
            detail: result.detail,
            latencyMs: result.latencyMs,
            responseCode: result.responseCode,
        };
        vectorSync.push(vectorSyncResult);
    }

    return {
        sessionId,
        storedInteractionCount: 1,
        vectorSync,
        persistenceMode:
            vectorTargets.length > 0 ? 'runtime_memory_plus_vector_sync' : 'runtime_memory',
    };
}

function buildMonitorResult(durationMs: number, review: ReviewResult): AgentTaskResult['monitor'] {
    runtimeMetrics.runCount += 1;
    runtimeMetrics.totalDurationMs += durationMs;

    if (review.decision === 'approved') {
        runtimeMetrics.approvedRuns += 1;
    } else {
        runtimeMetrics.rejectedRuns += 1;
    }

    const anomalies: string[] = [];
    if (durationMs > 5000) {
        anomalies.push('Run latency exceeded 5000ms.');
    }
    if (review.decision !== 'approved') {
        anomalies.push('Reviewer rejected or held the run for revision.');
    }

    return {
        runCount: runtimeMetrics.runCount,
        approvedRuns: runtimeMetrics.approvedRuns,
        rejectedRuns: runtimeMetrics.rejectedRuns,
        averageDurationMs: Math.round(runtimeMetrics.totalDurationMs / runtimeMetrics.runCount),
        anomalies,
    };
}

function buildSummary(plan: TaskPlan, execution: ExecutionResult, review: ReviewResult): string {
    return `${plan.summary} | ${execution.summary} | Reviewer ${review.decision}.`;
}

export function getAgentPlatformSnapshot(limit = 20) {
    return {
        environment: getAgentPlatformEnvironment(),
        history: agentPlatformMemoryStore.listRecent(limit),
    };
}

export async function orchestrateAgentTask(input: AgentTaskRequest): Promise<AgentTaskResult> {
    const startedAt = performance.now();
    const sessionId = input.sessionId?.trim() || crypto.randomUUID();
    const platform = getAgentPlatformEnvironment();
    const messages: StructuredAgentMessage[] = [];

    messages.push(
        createMessage('planner', 'all', 'task_received', 'info', 'Planner received a new task.', {
            task: sanitizePlainText(input.task, 280),
        })
    );

    const plan = planAgentTask(input);
    plan.plannerNarrative = await generatePlannerNarrative(input.task, plan, platform.integrations);
    messages.push(
        createMessage('planner', 'all', 'plan_created', 'success', 'Task graph prepared.', {
            inferredDomain: plan.inferredDomain,
            stepCount: plan.steps.length,
            plannerNarrative: plan.plannerNarrative,
        })
    );

    const [knowledge, research] = await Promise.all([
        Promise.resolve(retrieveKnowledge(input)),
        Promise.resolve(validateSources(input, plan.inferredDomain)),
    ]);

    messages.push(
        createMessage(
            'knowledge',
            'planner',
            'retrieval_completed',
            'success',
            'Knowledge retrieval finished.',
            {
                matches: knowledge.matchedMemories.length,
                vectorTargets: knowledge.vectorTargets.length,
            }
        )
    );
    messages.push(
        createMessage(
            'researcher',
            'planner',
            'research_validated',
            research.warnings.length > 0 ? 'warning' : 'success',
            'Research validation finished.',
            {
                sourceCount: research.validations.length,
                warnings: research.warnings,
            }
        )
    );

    const execution = await executeActions(input, sessionId);
    messages.push(
        createMessage(
            'executor',
            'reviewer',
            'execution_completed',
            execution.actions.some((action) => action.status !== 'completed')
                ? 'warning'
                : 'success',
            'Execution stage completed.',
            {
                mode: execution.mode,
                actionCount: execution.actions.length,
            }
        )
    );

    const review = reviewRun(input, research, execution);
    review.reviewNarrative = await generateReviewNarrative(
        input.task,
        review.findings,
        review.decision,
        platform.integrations
    );
    messages.push(
        createMessage(
            'reviewer',
            'all',
            'review_completed',
            review.decision === 'approved' ? 'success' : 'warning',
            `Reviewer ${review.decision}.`,
            {
                findings: review.findings,
                humanReviewRequired: review.humanReviewRequired,
                reviewNarrative: review.reviewNarrative,
            }
        )
    );

    const summary = buildSummary(plan, execution, review);
    const memory = await syncMemory(sessionId, input, summary, messages);
    messages.push(
        createMessage(
            'memory',
            'monitor',
            'memory_synced',
            'success',
            'Session memory persisted.',
            {
                persistenceMode: memory.persistenceMode,
                vectorSyncCount: memory.vectorSync.length,
            }
        )
    );

    const durationMs = Math.round(performance.now() - startedAt);
    const monitor = buildMonitorResult(durationMs, review);
    const completedAt = new Date().toISOString();
    messages.push(
        createMessage(
            'monitor',
            'all',
            'monitor_update',
            monitor.anomalies.length > 0 ? 'warning' : 'success',
            'Run metrics recorded.',
            {
                durationMs,
                anomalies: monitor.anomalies,
            }
        )
    );

    agentPlatformMemoryStore.addHistory({
        id: crypto.randomUUID(),
        sessionId,
        task: sanitizePlainText(input.task, 280),
        summary,
        inferredDomain: plan.inferredDomain,
        executionMode: execution.mode,
        decision: review.decision,
        humanReviewRequired: review.humanReviewRequired,
        durationMs,
        completedAt,
        metadata: input.metadata ?? {},
    });

    log.info('Agent platform run completed', {
        route: '/api/ai/agents',
        sessionId,
        durationMs,
        approved: review.decision === 'approved',
        agentCount: AGENT_DEFINITIONS.length,
    });

    return {
        sessionId,
        platform,
        plan,
        knowledge,
        research,
        execution,
        review,
        memory,
        monitor,
        messages,
        summary,
        completedAt,
    };
}

export function resetAgentPlatformRuntime(): void {
    runtimeMetrics.runCount = 0;
    runtimeMetrics.approvedRuns = 0;
    runtimeMetrics.rejectedRuns = 0;
    runtimeMetrics.totalDurationMs = 0;
    agentPlatformMemoryStore.reset();
}
