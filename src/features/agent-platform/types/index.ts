export const AGENT_ROLES = [
    'planner',
    'researcher',
    'knowledge',
    'executor',
    'reviewer',
    'memory',
    'monitor',
] as const;

export type AgentRole = (typeof AGENT_ROLES)[number];

export const INTEGRATION_CATEGORIES = [
    'llm',
    'vector_db',
    'automation',
    'browser',
    'api',
    'monitoring',
    'safety',
] as const;

export type IntegrationCategory = (typeof INTEGRATION_CATEGORIES)[number];

export const REGISTERED_INTEGRATIONS = [
    'gpt-5-mini',
    'claude-3',
    'mistral-7b',
    'deepseek-chat',
    'falcon-180b',
    'pinecone',
    'weaviate',
    'chromadb',
    'llamaindex',
    'n8n',
    'make',
    'zapier',
    'workbeaver',
    'flowhunt',
    'playwright',
    'puppeteer',
    'selenium',
    'google-workspace',
    'slack',
    'notion',
    'excel',
    'payment-processors',
    'emr-systems',
    'langsmith',
    'prometheus',
    'grafana',
    'custom-logging',
    'nemo-guardrails',
    'mcp',
    'human-in-the-loop',
] as const;

export type RegisteredIntegrationName = (typeof REGISTERED_INTEGRATIONS)[number];

export const TASK_DOMAINS = ['marketing', 'automation', 'rag', 'data', 'general'] as const;
export type TaskDomain = (typeof TASK_DOMAINS)[number];

export const TASK_PRIORITIES = ['low', 'normal', 'high', 'critical'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const EXECUTION_MODES = ['plan_only', 'execute'] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const SOURCE_TYPES = [
    'official_doc',
    'api_reference',
    'policy',
    'dataset',
    'article',
    'user_provided',
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export const ACTION_TYPES = ['webhook', 'api_call', 'browser_run'] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export const INTEGRATION_STATUSES = [
    'connected',
    'ready',
    'degraded',
    'missing_credentials',
    'disabled',
] as const;

export type IntegrationStatusValue = (typeof INTEGRATION_STATUSES)[number];

export const INTEGRATION_CONNECTION_MODES = ['native', 'gateway', 'built-in'] as const;

export type IntegrationConnectionMode = (typeof INTEGRATION_CONNECTION_MODES)[number];

export const WORKFLOW_STEP_STATUSES = [
    'pending',
    'ready',
    'running',
    'completed',
    'blocked',
] as const;

export type WorkflowStepStatus = (typeof WORKFLOW_STEP_STATUSES)[number];

export const MESSAGE_STATUSES = ['info', 'success', 'warning', 'error'] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export interface AgentDefinition {
    role: AgentRole;
    name: string;
    responsibilities: string[];
}

export interface AgentPlatformRule {
    id: string;
    description: string;
    enforcedBy: AgentRole[];
    severity: 'info' | 'warn' | 'error';
}

export interface SourceInput {
    id?: string;
    title: string;
    url: string;
    type: SourceType;
    provider?: string;
    retrievedAt?: string;
}

export interface SourceValidation {
    source: SourceInput;
    authoritative: boolean;
    fresh: boolean;
    status: 'validated' | 'needs_review' | 'rejected';
    reasons: string[];
}

export interface AutomationAction {
    id?: string;
    provider: RegisteredIntegrationName;
    type: ActionType;
    operation: string;
    payload?: Record<string, unknown>;
    timeoutMs?: number;
    requireApproval?: boolean;
}

export interface WorkflowStep {
    id: string;
    title: string;
    description: string;
    assignedTo: AgentRole;
    dependsOn: string[];
    status: WorkflowStepStatus;
}

export interface StructuredAgentMessage {
    id: string;
    timestamp: string;
    from: AgentRole;
    to: AgentRole | 'all';
    type: string;
    status: MessageStatus;
    summary: string;
    payload?: Record<string, unknown>;
}

export interface IntegrationStatus {
    name: RegisteredIntegrationName;
    category: IntegrationCategory;
    connectionMode: IntegrationConnectionMode;
    configured: boolean;
    enabled: boolean;
    status: IntegrationStatusValue;
    endpoint: string | null;
    requiredEnv: string[];
    missingEnv: string[];
    capabilities: string[];
    notes: string[];
}

export interface StartupChecklistItem {
    id: string;
    label: string;
    status: 'complete' | 'attention';
    details: string;
}

export interface AgentPlatformEnvironment {
    agents: AgentDefinition[];
    rules: AgentPlatformRule[];
    integrations: IntegrationStatus[];
    startupChecklist: StartupChecklistItem[];
    operationalReady: boolean;
    externalConnectivityComplete: boolean;
}

export interface AgentTaskRequest {
    task: string;
    objective?: string;
    domain?: TaskDomain;
    priority?: TaskPriority;
    executionMode?: ExecutionMode;
    requireHumanReview?: boolean;
    strictSourceValidation?: boolean;
    sessionId?: string;
    sourceInputs?: SourceInput[];
    automationActions?: AutomationAction[];
    metadata?: Record<string, string>;
}

export interface TaskPlan {
    inferredDomain: TaskDomain;
    summary: string;
    steps: WorkflowStep[];
    highValueFocus: string[];
    plannerNarrative?: string | null;
}

export interface KnowledgeRetrievalResult {
    matchedMemories: Array<{
        id: string;
        sessionId: string;
        score: number;
        summary: string;
        createdAt: string;
    }>;
    vectorTargets: IntegrationStatus[];
    notes: string[];
}

export interface ResearcherResult {
    validations: SourceValidation[];
    recommendedSources: SourceInput[];
    warnings: string[];
}

export interface ActionExecutionResult {
    id: string;
    provider: RegisteredIntegrationName;
    operation: string;
    status: 'completed' | 'skipped' | 'failed';
    detail: string;
    latencyMs?: number;
    responseCode?: number;
}

export interface ExecutionResult {
    mode: ExecutionMode;
    actions: ActionExecutionResult[];
    summary: string;
}

export interface ReviewResult {
    decision: 'approved' | 'needs_revision';
    approvedBy: AgentRole;
    humanReviewRequired: boolean;
    findings: string[];
    reviewNarrative?: string | null;
}

export interface MemorySyncResult {
    sessionId: string;
    storedInteractionCount: number;
    vectorSync: ActionExecutionResult[];
    persistenceMode: 'runtime_memory' | 'runtime_memory_plus_vector_sync';
}

export interface MonitorResult {
    runCount: number;
    approvedRuns: number;
    rejectedRuns: number;
    averageDurationMs: number;
    anomalies: string[];
}

export interface AgentPlatformRunHistoryEntry {
    id: string;
    sessionId: string;
    task: string;
    summary: string;
    inferredDomain: TaskDomain;
    executionMode: ExecutionMode;
    decision: ReviewResult['decision'];
    humanReviewRequired: boolean;
    durationMs: number;
    completedAt: string;
}

export interface AgentPlatformSnapshot {
    environment: AgentPlatformEnvironment;
    history: AgentPlatformRunHistoryEntry[];
}

export interface AgentTaskResult {
    sessionId: string;
    platform: AgentPlatformEnvironment;
    plan: TaskPlan;
    knowledge: KnowledgeRetrievalResult;
    research: ResearcherResult;
    execution: ExecutionResult;
    review: ReviewResult;
    memory: MemorySyncResult;
    monitor: MonitorResult;
    messages: StructuredAgentMessage[];
    summary: string;
    completedAt: string;
}
