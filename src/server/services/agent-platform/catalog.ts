import type {
    AgentDefinition,
    AgentPlatformEnvironment,
    AgentPlatformRule,
    IntegrationCategory,
    IntegrationConnectionMode,
    IntegrationStatus,
    RegisteredIntegrationName,
    StartupChecklistItem,
} from '@/domains/agent-platform';

interface IntegrationBlueprint {
    name: RegisteredIntegrationName;
    category: IntegrationCategory;
    connectionMode: IntegrationConnectionMode;
    requiredEnv: string[];
    endpointEnv?: string;
    defaultEndpoint?: string;
    capabilities: string[];
    notes?: string[];
    builtIn?: boolean;
}

export const AGENT_DEFINITIONS: AgentDefinition[] = [
    {
        role: 'planner',
        name: 'Planner Agent',
        responsibilities: [
            'Decompose incoming work into an executable graph',
            'Assign steps to the correct specialist agent',
            'Prioritize high-value, low-latency actions first',
        ],
    },
    {
        role: 'researcher',
        name: 'Researcher Agent',
        responsibilities: [
            'Validate source quality and freshness',
            'Prefer authoritative documentation and verified references',
            'Flag unsupported or stale inputs before execution',
        ],
    },
    {
        role: 'knowledge',
        name: 'RAG / Knowledge Agent',
        responsibilities: [
            'Retrieve reusable memory and prior task context',
            'Prepare vector-sync payloads for external knowledge stores',
            'Reduce redundant queries by reusing previous context',
        ],
    },
    {
        role: 'executor',
        name: 'Coder / Executor Agent',
        responsibilities: [
            'Dispatch approved automation and API actions',
            'Use allow-listed tool connectors only',
            'Capture execution latency, failures, and payload traces safely',
        ],
    },
    {
        role: 'reviewer',
        name: 'Reviewer Agent',
        responsibilities: [
            'Approve or reject outputs before completion',
            'Audit execution quality, safety, and compliance checks',
            'Require human review when requested or risk signals appear',
        ],
    },
    {
        role: 'memory',
        name: 'Memory Agent',
        responsibilities: [
            'Persist task steps, summaries, and structured agent messages',
            'Prepare vector-store sync payloads for future retrieval',
            'Maintain session context across runtime executions',
        ],
    },
    {
        role: 'monitor',
        name: 'Monitor Agent',
        responsibilities: [
            'Track throughput, approval rates, and latency',
            'Surface anomalies and connector failures',
            'Log platform telemetry through the shared logging layer',
        ],
    },
];

export const AGENT_PLATFORM_RULES: AgentPlatformRule[] = [
    {
        id: 'structured-messages',
        description: 'Agents must communicate through structured messages.',
        enforcedBy: ['planner', 'memory', 'monitor'],
        severity: 'error',
    },
    {
        id: 'automatic-decomposition',
        description: 'All tasks are decomposed automatically before execution.',
        enforcedBy: ['planner'],
        severity: 'error',
    },
    {
        id: 'source-validation',
        description: 'Authoritative and current references are preferred and validated.',
        enforcedBy: ['researcher', 'reviewer'],
        severity: 'error',
    },
    {
        id: 'vector-memory-sync',
        description: 'Outputs are prepared for vector-store sync for future retrieval.',
        enforcedBy: ['knowledge', 'memory'],
        severity: 'warn',
    },
    {
        id: 'secure-execution',
        description: 'Automation executes through registered connectors with logging and errors.',
        enforcedBy: ['executor', 'monitor'],
        severity: 'error',
    },
    {
        id: 'review-before-completion',
        description: 'Reviewer approval is mandatory before a task completes.',
        enforcedBy: ['reviewer'],
        severity: 'error',
    },
    {
        id: 'persistent-context',
        description:
            'Memory context is retained across runtime sessions and prepared for external sync.',
        enforcedBy: ['memory'],
        severity: 'warn',
    },
    {
        id: 'monitoring-active',
        description:
            'Execution metrics, anomalies, and connector failures are monitored continuously.',
        enforcedBy: ['monitor'],
        severity: 'error',
    },
];

const INTEGRATION_BLUEPRINTS: IntegrationBlueprint[] = [
    {
        name: 'gpt-5-mini',
        category: 'llm',
        connectionMode: 'native',
        requiredEnv: ['OPENAI_API_KEY'],
        endpointEnv: 'OPENAI_BASE_URL',
        defaultEndpoint: 'https://api.openai.com/v1',
        capabilities: ['planning', 'summarization', 'tool-calling'],
        notes: ['Defaults to vendor-managed API when OPENAI_BASE_URL is not set.'],
    },
    {
        name: 'claude-3',
        category: 'llm',
        connectionMode: 'native',
        requiredEnv: ['ANTHROPIC_API_KEY'],
        endpointEnv: 'ANTHROPIC_BASE_URL',
        defaultEndpoint: 'https://api.anthropic.com/v1',
        capabilities: ['analysis', 'review', 'compliance checks'],
    },
    {
        name: 'mistral-7b',
        category: 'llm',
        connectionMode: 'native',
        requiredEnv: ['MISTRAL_API_KEY'],
        endpointEnv: 'MISTRAL_BASE_URL',
        defaultEndpoint: 'https://api.mistral.ai/v1',
        capabilities: ['cost-sensitive generation', 'fallback reasoning'],
    },
    {
        name: 'deepseek-chat',
        category: 'llm',
        connectionMode: 'native',
        requiredEnv: ['DEEPSEEK_API_KEY'],
        endpointEnv: 'DEEPSEEK_BASE_URL',
        defaultEndpoint: 'https://api.deepseek.com/v1',
        capabilities: ['planning', 'summarization', 'cost-sensitive generation'],
        notes: ['OpenAI-compatible API. Defaults to deepseek-chat model.'],
    },
    {
        name: 'falcon-180b',
        category: 'llm',
        connectionMode: 'gateway',
        requiredEnv: ['FALCON_API_KEY', 'FALCON_BASE_URL'],
        endpointEnv: 'FALCON_BASE_URL',
        capabilities: ['large-context inference', 'fallback batch generation'],
    },
    {
        name: 'pinecone',
        category: 'vector_db',
        connectionMode: 'gateway',
        requiredEnv: ['PINECONE_INGEST_URL'],
        endpointEnv: 'PINECONE_INGEST_URL',
        capabilities: ['vector upserts', 'semantic recall'],
    },
    {
        name: 'weaviate',
        category: 'vector_db',
        connectionMode: 'gateway',
        requiredEnv: ['WEAVIATE_INGEST_URL'],
        endpointEnv: 'WEAVIATE_INGEST_URL',
        capabilities: ['hybrid search', 'semantic recall'],
    },
    {
        name: 'chromadb',
        category: 'vector_db',
        connectionMode: 'gateway',
        requiredEnv: ['CHROMADB_INGEST_URL'],
        endpointEnv: 'CHROMADB_INGEST_URL',
        capabilities: ['local vector persistence', 'lightweight memory sync'],
    },
    {
        name: 'llamaindex',
        category: 'vector_db',
        connectionMode: 'gateway',
        requiredEnv: ['LLAMAINDEX_INGEST_URL'],
        endpointEnv: 'LLAMAINDEX_INGEST_URL',
        capabilities: ['index orchestration', 'retrieval pipelines'],
    },
    {
        name: 'n8n',
        category: 'automation',
        connectionMode: 'gateway',
        requiredEnv: ['N8N_WEBHOOK_URL'],
        endpointEnv: 'N8N_WEBHOOK_URL',
        capabilities: ['workflow execution', 'webhook automation'],
    },
    {
        name: 'make',
        category: 'automation',
        connectionMode: 'gateway',
        requiredEnv: ['MAKE_WEBHOOK_URL'],
        endpointEnv: 'MAKE_WEBHOOK_URL',
        capabilities: ['scenario execution', 'webhook automation'],
    },
    {
        name: 'zapier',
        category: 'automation',
        connectionMode: 'gateway',
        requiredEnv: ['ZAPIER_WEBHOOK_URL'],
        endpointEnv: 'ZAPIER_WEBHOOK_URL',
        capabilities: ['zap triggers', 'cross-system automation'],
    },
    {
        name: 'workbeaver',
        category: 'automation',
        connectionMode: 'gateway',
        requiredEnv: ['WORKBEAVER_WEBHOOK_URL'],
        endpointEnv: 'WORKBEAVER_WEBHOOK_URL',
        capabilities: ['worker orchestration', 'job execution'],
    },
    {
        name: 'flowhunt',
        category: 'automation',
        connectionMode: 'gateway',
        requiredEnv: ['FLOWHUNT_WEBHOOK_URL'],
        endpointEnv: 'FLOWHUNT_WEBHOOK_URL',
        capabilities: ['agentic workflow routing', 'automation dispatch'],
    },
    {
        name: 'playwright',
        category: 'browser',
        connectionMode: 'gateway',
        requiredEnv: ['PLAYWRIGHT_RUNNER_URL'],
        endpointEnv: 'PLAYWRIGHT_RUNNER_URL',
        capabilities: ['browser automation', 'workflow verification'],
    },
    {
        name: 'puppeteer',
        category: 'browser',
        connectionMode: 'gateway',
        requiredEnv: ['PUPPETEER_RUNNER_URL'],
        endpointEnv: 'PUPPETEER_RUNNER_URL',
        capabilities: ['scraping', 'browser automation'],
    },
    {
        name: 'selenium',
        category: 'browser',
        connectionMode: 'gateway',
        requiredEnv: ['SELENIUM_GRID_URL'],
        endpointEnv: 'SELENIUM_GRID_URL',
        capabilities: ['grid-based browser testing', 'legacy automation'],
    },
    {
        name: 'google-workspace',
        category: 'api',
        connectionMode: 'gateway',
        requiredEnv: ['GOOGLE_WORKSPACE_GATEWAY_URL'],
        endpointEnv: 'GOOGLE_WORKSPACE_GATEWAY_URL',
        capabilities: ['gmail', 'sheets', 'calendar'],
    },
    {
        name: 'slack',
        category: 'api',
        connectionMode: 'gateway',
        requiredEnv: ['SLACK_GATEWAY_URL'],
        endpointEnv: 'SLACK_GATEWAY_URL',
        capabilities: ['channel posting', 'workflow notifications'],
    },
    {
        name: 'notion',
        category: 'api',
        connectionMode: 'gateway',
        requiredEnv: ['NOTION_GATEWAY_URL'],
        endpointEnv: 'NOTION_GATEWAY_URL',
        capabilities: ['knowledge sync', 'workspace updates'],
    },
    {
        name: 'excel',
        category: 'api',
        connectionMode: 'gateway',
        requiredEnv: ['EXCEL_GATEWAY_URL'],
        endpointEnv: 'EXCEL_GATEWAY_URL',
        capabilities: ['spreadsheet updates', 'report exports'],
    },
    {
        name: 'payment-processors',
        category: 'api',
        connectionMode: 'gateway',
        requiredEnv: ['PAYMENT_GATEWAY_URL'],
        endpointEnv: 'PAYMENT_GATEWAY_URL',
        capabilities: ['payment status sync', 'billing actions'],
    },
    {
        name: 'emr-systems',
        category: 'api',
        connectionMode: 'gateway',
        requiredEnv: ['EMR_GATEWAY_URL'],
        endpointEnv: 'EMR_GATEWAY_URL',
        capabilities: ['clinical record sync', 'patient workflow handoff'],
    },
    {
        name: 'langsmith',
        category: 'monitoring',
        connectionMode: 'gateway',
        requiredEnv: ['LANGSMITH_ENDPOINT'],
        endpointEnv: 'LANGSMITH_ENDPOINT',
        capabilities: ['trace logging', 'run analysis'],
    },
    {
        name: 'prometheus',
        category: 'monitoring',
        connectionMode: 'gateway',
        requiredEnv: ['PROMETHEUS_PUSHGATEWAY_URL'],
        endpointEnv: 'PROMETHEUS_PUSHGATEWAY_URL',
        capabilities: ['metrics shipping', 'time-series telemetry'],
    },
    {
        name: 'grafana',
        category: 'monitoring',
        connectionMode: 'gateway',
        requiredEnv: ['GRAFANA_ANNOTATIONS_URL'],
        endpointEnv: 'GRAFANA_ANNOTATIONS_URL',
        capabilities: ['annotations', 'dashboard correlation'],
    },
    {
        name: 'custom-logging',
        category: 'monitoring',
        connectionMode: 'built-in',
        requiredEnv: [],
        capabilities: ['server logs', 'sanitized audit context'],
        notes: ['Backed by the shared AMC logger.'],
        builtIn: true,
    },
    {
        name: 'nemo-guardrails',
        category: 'safety',
        connectionMode: 'gateway',
        requiredEnv: ['NEMO_GUARDRAILS_URL'],
        endpointEnv: 'NEMO_GUARDRAILS_URL',
        capabilities: ['guardrail evaluation', 'policy checks'],
    },
    {
        name: 'mcp',
        category: 'safety',
        connectionMode: 'gateway',
        requiredEnv: ['MCP_GATEWAY_URL'],
        endpointEnv: 'MCP_GATEWAY_URL',
        capabilities: ['protocol mediation', 'tool contract enforcement'],
    },
    {
        name: 'human-in-the-loop',
        category: 'safety',
        connectionMode: 'gateway',
        requiredEnv: ['HITL_REVIEW_URL'],
        endpointEnv: 'HITL_REVIEW_URL',
        capabilities: ['manual approval workflows', 'escalation'],
    },
];

export function getIntegrationStatuses(): IntegrationStatus[] {
    return INTEGRATION_BLUEPRINTS.map((blueprint) => {
        const missingEnv = blueprint.requiredEnv.filter((name) => !process.env[name]?.trim());
        const endpoint = blueprint.endpointEnv
            ? (process.env[blueprint.endpointEnv]?.trim() ?? blueprint.defaultEndpoint ?? null)
            : (blueprint.defaultEndpoint ?? null);

        if (blueprint.builtIn) {
            return {
                name: blueprint.name,
                category: blueprint.category,
                connectionMode: blueprint.connectionMode,
                configured: true,
                enabled: true,
                status: 'connected',
                endpoint,
                requiredEnv: blueprint.requiredEnv,
                missingEnv,
                capabilities: blueprint.capabilities,
                notes: blueprint.notes ?? [],
            } satisfies IntegrationStatus;
        }

        const configured = missingEnv.length === 0;
        const status = configured
            ? endpoint || blueprint.category === 'llm'
                ? 'connected'
                : 'ready'
            : blueprint.requiredEnv.length > 0
              ? 'missing_credentials'
              : 'disabled';

        return {
            name: blueprint.name,
            category: blueprint.category,
            connectionMode: blueprint.connectionMode,
            configured,
            enabled: configured,
            status,
            endpoint,
            requiredEnv: blueprint.requiredEnv,
            missingEnv,
            capabilities: blueprint.capabilities,
            notes: blueprint.notes ?? [],
        } satisfies IntegrationStatus;
    });
}

function buildStartupChecklist(integrations: IntegrationStatus[]): StartupChecklistItem[] {
    const vectorConnected = integrations.some(
        (integration) => integration.category === 'vector_db' && integration.status === 'connected'
    );
    const automationConnected = integrations.some(
        (integration) => integration.category === 'automation' && integration.status === 'connected'
    );
    const safetyConnected = integrations.some(
        (integration) => integration.category === 'safety' && integration.status === 'connected'
    );
    const monitoringConnected = integrations.some(
        (integration) => integration.category === 'monitoring' && integration.status === 'connected'
    );

    return [
        {
            id: 'agents',
            label: 'All seven agents initialized',
            status: 'complete',
            details: `${AGENT_DEFINITIONS.length} agents registered and ready for orchestration.`,
        },
        {
            id: 'reviewer-gate',
            label: 'Reviewer approval gate enabled',
            status: 'complete',
            details: 'Tasks cannot complete without reviewer approval.',
        },
        {
            id: 'vector-connectivity',
            label: 'Vector databases connected',
            status: vectorConnected ? 'complete' : 'attention',
            details: vectorConnected
                ? 'At least one vector ingestion endpoint is configured.'
                : 'Configure one of PINECONE_INGEST_URL, WEAVIATE_INGEST_URL, CHROMADB_INGEST_URL, or LLAMAINDEX_INGEST_URL.',
        },
        {
            id: 'automation-connectivity',
            label: 'Automation platforms connected',
            status: automationConnected ? 'complete' : 'attention',
            details: automationConnected
                ? 'At least one automation webhook is available for execution.'
                : 'Configure an automation webhook such as N8N_WEBHOOK_URL or ZAPIER_WEBHOOK_URL.',
        },
        {
            id: 'monitoring-connectivity',
            label: 'Monitoring active',
            status: monitoringConnected ? 'complete' : 'attention',
            details: monitoringConnected
                ? 'Shared logging and at least one external monitoring connector are active.'
                : 'Shared logging is active. Configure LangSmith, Prometheus, or Grafana endpoints for external telemetry.',
        },
        {
            id: 'safety-connectivity',
            label: 'Safety and compliance protocol coverage',
            status: safetyConnected ? 'complete' : 'attention',
            details: safetyConnected
                ? 'At least one external safety protocol connector is configured.'
                : 'Configure NeMo Guardrails, MCP, or HITL endpoints for external safety escalation.',
        },
    ];
}

export function getIntegrationStatusByName(
    integrations: IntegrationStatus[],
    name: RegisteredIntegrationName
): IntegrationStatus | undefined {
    return integrations.find((integration) => integration.name === name);
}

export function getAgentPlatformEnvironment(): AgentPlatformEnvironment {
    const integrations = getIntegrationStatuses();
    const startupChecklist = buildStartupChecklist(integrations);

    return {
        agents: AGENT_DEFINITIONS,
        rules: AGENT_PLATFORM_RULES,
        integrations,
        startupChecklist,
        operationalReady: true,
        externalConnectivityComplete: startupChecklist.every((item) => item.status === 'complete'),
    };
}
