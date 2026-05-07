/**
 * AI SEO Governance - Governance layer for AI-generated SEO content
 *
 * AMC 21-System Architecture:
 * - System 13: Content Quality & E-E-A-T Engine
 * - System 8: Security & Compliance (audit, PII)
 * - System 18: Analytics & Feedback Intelligence
 */

// ============================================================================
// GENERATION TYPES
// ============================================================================

export const AI_GENERATION_STATUS = [
    'pending',           // Waiting to start
    'generating',        // In progress
    'completed',         // Successfully generated
    'failed',            // Generation error
    'reviewing',         // Pending human review
    'approved',          // Approved for use
    'rejected',          // Rejected
    'published',         // Live in production
    'rolled_back',       // Reverted to previous
] as const;

export type AiGenerationStatus = (typeof AI_GENERATION_STATUS)[number];

export const AI_CONTENT_TYPES = [
    'seo_title',
    'seo_description',
    'seo_keywords',
    'content_variant',
    'faq_content',
    'procedure_description',
    'location_content',
    'meta_description',
    'og_description',
    'structured_data',
] as const;

export type AiContentType = (typeof AI_CONTENT_TYPES)[number];

export const AI_MODEL_PROVIDERS = [
    'gemini',
    'openai',
    'anthropic',
    'cohere',
    'local',
] as const;

export type AiModelProvider = (typeof AI_MODEL_PROVIDERS)[number];

// ============================================================================
// PROMPT VERSIONING
// ============================================================================

export interface PromptVersion {
    id: string;
    promptId: string;           // Parent prompt identifier
    version: number;              // Sequential version number

    // Content
    name: string;
    description?: string;
    systemPrompt: string;
    userPromptTemplate: string;

    // Configuration
    modelConfig: {
        provider: AiModelProvider;
        model: string;
        temperature: number;
        maxTokens: number;
        topP?: number;
        frequencyPenalty?: number;
        presencePenalty?: number;
    };

    // Variables/schema
    inputSchema: Record<string, unknown>;  // JSON schema for inputs
    outputSchema: Record<string, unknown>; // Expected output schema
    exampleInputs: Record<string, unknown>[];
    exampleOutputs: Record<string, unknown>[];

    // Validation rules
    validationRules: Array<{
        type: 'length' | 'regex' | 'json_schema' | 'keyword' | 'custom';
        config: Record<string, unknown>;
        severity: 'error' | 'warning';
    }> ;

    // Metadata
    createdBy: number;
    createdAt: string;
    updatedAt: string;
    tags: string[];
    isActive: boolean;
    deprecatedAt?: string;
    deprecatedBy?: number;
    deprecationReason?: string;
}

// ============================================================================
// GENERATION HISTORY (Immutable)
// ============================================================================

export interface GenerationRecord {
    id: string;
    requestId: string;          // Unique request identifier

    // Context
    promptVersionId: string;
    promptVersion: number;
    contentType: AiContentType;

    // Target entity
    targetEntity: {
        type: 'procedure' | 'location' | 'content_location' | 'news' | 'staff' | 'service';
        id: number;
        slug: string;
        locale: string;
    };

    // Input data (sanitized)
    inputData: {
        variables: Record<string, unknown>;
        context: Record<string, unknown>;
        previousContent?: string;  // For regeneration context
    };

    // Generation details
    generation: {
        startedAt: string;
        completedAt?: string;
        durationMs: number;
        status: AiGenerationStatus;
        error?: string;
        errorCode?: string;
        retryCount: number;
    };

    // Model info
    model: {
        provider: AiModelProvider;
        model: string;
        modelVersion?: string;
        apiVersion?: string;
    };

    // Output
    output: {
        raw: string;                // Raw model output
        parsed?: unknown;         // Parsed structured data
        validated: boolean;
        validationErrors?: string[];
    };

    // Token usage
    tokens: {
        prompt: number;
        completion: number;
        total: number;
        costUsd?: number;
    };

    // Content hash for integrity
    contentHash: string;
    previousContentHash?: string;

    // Audit
    createdAt: string;
    createdBy: number;
    ipAddress?: string;
    userAgent?: string;
}

// ============================================================================
// CONTENT DIFFS
// ============================================================================

export interface ContentDiff {
    id: string;
    generationId: string;
    previousGenerationId?: string;

    // Diff metadata
    diffType: 'new' | 'regeneration' | 'edit' | 'rollback';
    comparedAt: string;

    // Content comparison
    before: {
        content: string;
        hash: string;
        generationId?: string;
    };
    after: {
        content: string;
        hash: string;
        generationId: string;
    };

    // Structured diff
    changes: Array<{
        type: 'added' | 'removed' | 'modified' | 'unchanged';
        path: string;              // Field path (e.g., "seo_title")
        oldValue?: unknown;
        newValue?: unknown;
        significance: 'critical' | 'major' | 'minor' | 'cosmetic';
    }> ;

    // Statistics
    stats: {
        additions: number;         // Characters added
        deletions: number;         // Characters removed
        similarity: number;      // 0-1 similarity score
        semanticChange: number;  // Estimated semantic impact
    };

    // Visual diff (for UI)
    visualDiff?: {
        html: string;              // HTML diff for display
        markdown: string;          // Markdown diff
    };
}

// ============================================================================
// HALLUCINATION DETECTION
// ============================================================================

export interface HallucinationCheck {
    id: string;
    generationId: string;

    // Check configuration
    checkType: 'fact_verification' | 'entity_consistency' | 'reference_check' | 'medical_accuracy';
    severity: 'critical' | 'high' | 'medium' | 'low';

    // Detection results
    detected: boolean;
    confidence: number;          // 0-1 confidence score

    // Details
    findings: Array<{
        type: 'fabricated_fact' | 'incorrect_entity' | 'unsupported_claim' | 'medical_inaccuracy' | 'outdated_info';
        description: string;
        evidence: string;
        suggestedCorrection?: string;
        sources?: string[];
    }> ;

    // Verification
    verifiedBy?: number;
    verifiedAt?: string;
    verificationNotes?: string;

    // Automated checks performed
    checksPerformed: string[];
    checkedAt: string;
}

// ============================================================================
// TRUST SCORING
// ============================================================================

export interface TrustScore {
    generationId: string;
    calculatedAt: string;

    // Overall score
    overall: number;             // 0-100
    tier: 'excellent' | 'good' | 'fair' | 'poor' | 'untrusted';

    // Component scores
    components: {
        modelReliability: number;      // Based on model/provider history
        promptQuality: number;         // Prompt version maturity
        outputQuality: number;         // Validation results
        hallucinationRisk: number;     // Inverse of hallucination score
        humanVerification: number;       // Review status
        medicalAccuracy: number;         // Medical review score
        historicalPerformance: number;   // Entity type success rate
    };

    // Risk factors
    riskFactors: Array<{
        factor: string;
        weight: number;
        impact: number;
        description: string;
    }> ;

    // Calculation metadata
    algorithmVersion: string;
    calculationDurationMs: number;
}

// ============================================================================
// APPROVAL WORKFLOW
// ============================================================================

export const APPROVAL_STATES = [
    'pending_review',
    'in_medical_review',
    'medical_approved',
    'medical_rejected',
    'in_editorial_review',
    'editorial_approved',
    'editorial_rejected',
    'fully_approved',
    'rejected',
] as const;

export type ApprovalState = (typeof APPROVAL_STATES)[number];

export interface ApprovalWorkflow {
    id: string;
    generationId: string;

    // Current state
    state: ApprovalState;
    startedAt: string;
    completedAt?: string;

    // Assignment
    assignedTo?: number;
    assignedAt?: string;
    assignedBy?: number;

    // Review stages
    stages: Array<{
        name: 'medical_review' | 'editorial_review' | 'seo_review' | 'final_approval';
        state: 'pending' | 'in_progress' | 'approved' | 'rejected' | 'skipped';
        assignedTo?: number;
        startedAt?: string;
        completedAt?: string;
        notes?: string;
        checklist: Array<{
            item: string;
            checked: boolean;
            checkedBy?: number;
            checkedAt?: string;
        }> ;
    }> ;

    // Decisions
    decisions: Array<{
        stage: string;
        decision: 'approve' | 'reject' | 'request_changes' | 'escalate';
        madeBy: number;
        madeAt: string;
        notes: string;
        changesRequested?: string[];
    }> ;

    // Auto-approval settings
    autoApproveThreshold?: number;     // Trust score threshold
    autoApproved: boolean;
    autoApprovedAt?: string;

    // Escalation
    escalatedTo?: number;
    escalatedAt?: string;
    escalationReason?: string;
}

// ============================================================================
// MEDICAL REVIEW
// ============================================================================

export interface MedicalReview {
    id: string;
    generationId: string;
    workflowId: string;

    // Medical professional assignment
    assignedTo: number;
    assignedAt: string;
    dueDate?: string;

    // Review checklist
    checklist: {
        factualAccuracy: boolean;
        medicalTerminology: boolean;
        claimSupport: boolean;
        contraindications: boolean;
        ymylCompliance: boolean;
        disclaimerPresent: boolean;
    };

    // Findings
    findings: Array<{
        severity: 'critical' | 'major' | 'minor';
        category: 'factual_error' | 'terminology' | 'unsupported_claim' | 'missing_context' | 'regulatory';
        description: string;
        location?: string;
        suggestedFix?: string;
    }> ;

    // Decision
    decision: 'approved' | 'approved_with_changes' | 'rejected' | 'needs_revision';
    notes: string;

    // Timing
    startedAt?: string;
    completedAt?: string;
    durationMs?: number;
}

// ============================================================================
// AUDIT TRAIL (Immutable)
// ============================================================================

export interface AiAuditEvent {
    id: string;
    timestamp: string;
    requestId: string;

    // Actor
    actor: {
        type: 'user' | 'system' | 'api' | 'webhook';
        userId?: number;
        email?: string;
        ip?: string;
        sessionId?: string;
    };

    // Action
    action: {
        type: 'generation_started' | 'generation_completed' | 'generation_failed' |
               'content_validated' | 'hallucination_checked' | 'trust_scored' |
               'submitted_for_review' | 'review_assigned' | 'review_completed' |
               'approved' | 'rejected' | 'published' | 'rolled_back' |
               'prompt_updated' | 'model_changed';
        entityType: 'generation' | 'workflow' | 'prompt' | 'content';
        entityId: string;
    };

    // Context
    context: {
        generationId?: string;
        promptVersionId?: string;
        workflowId?: string;
        targetEntity?: {
            type: string;
            id: number;
        };
    };

    // Changes (for mutating actions)
    changes?: {
        before: unknown;
        after: unknown;
        diff: unknown;
    };

    // Metadata
    metadata: {
        userAgent?: string;
        correlationId?: string;
        triggeredBy?: string;
    };

    // Integrity
    integrityHash: string;     // HMAC for tamper detection
}

// ============================================================================
// ROLLBACK
// ============================================================================

export interface RollbackOperation {
    id: string;
    generationId: string;        // The generation being rolled back
    targetGenerationId: string; // Rollback to this previous version

    // Metadata
    requestedBy: number;
    requestedAt: string;
    reason: string;

    // Approval (for significant rollbacks)
    requiresApproval: boolean;
    approvedBy?: number;
    approvedAt?: string;

    // Execution
    executedAt?: string;
    status: 'pending' | 'approved' | 'executing' | 'completed' | 'failed';
    error?: string;

    // Impact
    impact: {
        affectedUrls: string[];
        contentTypes: AiContentType[];
        estimatedSeoImpact: 'positive' | 'neutral' | 'negative';
    };

    // Verification
    verifiedAt?: string;
    verifiedBy?: number;
    verificationNotes?: string;
}

// ============================================================================
// OBSERVABILITY
// ============================================================================

export interface GenerationMetrics {
    timestamp: string;
    window: '1h' | '24h' | '7d' | '30d';

    // Volume
    totalGenerations: number;
    byStatus: Record<AiGenerationStatus, number>;
    byContentType: Record<AiContentType, number>;
    byModel: Record<string, number>;

    // Performance
    avgLatencyMs: number;
    p50LatencyMs: number;
    p95LatencyMs: number;
    p99LatencyMs: number;

    // Quality
    avgTrustScore: number;
    hallucinationRate: number;
    validationFailureRate: number;
    approvalRate: number;

    // Cost
    totalTokens: number;
    totalCostUsd: number;
    avgCostPerGeneration: number;

    // Errors
    errorRate: number;
    topErrors: Array<{
        code: string;
        count: number;
        message: string;
    }> ;
}

export interface ModelPerformance {
    model: string;
    provider: AiModelProvider;
    period: string;

    // Usage
    totalRequests: number;
    totalTokens: number;

    // Quality metrics
    avgOutputQuality: number;
    hallucinationRate: number;
    validationSuccessRate: number;

    // Performance
    avgLatencyMs: number;
    errorRate: number;

    // Cost efficiency
    costPer1KTokens: number;
    costPerQualityPoint: number;
}

// ============================================================================
// API TYPES
// ============================================================================

export interface GenerateRequest {
    promptVersionId: string;
    contentType: AiContentType;
    targetEntity: {
        type: string;
        id: number;
        locale: string;
    };
    variables: Record<string, unknown>;
    context?: Record<string, unknown>;
    options?: {
        requireApproval?: boolean;
        autoPublish?: boolean;
        previousContent?: string;
        preferredModel?: string;
    };
}

export interface GenerateResponse {
    generationId: string;
    status: AiGenerationStatus;
    output?: unknown;
    trustScore?: number;
    requiresReview: boolean;
    estimatedReviewTime?: number;
}

export interface ReviewSubmitRequest {
    workflowId: string;
    stage: string;
    decision: 'approve' | 'reject' | 'request_changes';
    notes: string;
    checklist?: Record<string, boolean>;
    findings?: MedicalReview['findings'];
}

export interface RollbackRequest {
    generationId: string;
    targetGenerationId: string;
    reason: string;
    force?: boolean;  // Skip approval for minor rollbacks
}

export interface AuditQueryRequest {
    startDate?: string;
    endDate?: string;
    actorId?: number;
    actionType?: string;
    entityId?: string;
    limit?: number;
    offset?: number;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

export interface AiGovernanceConfig {
    // Generation limits
    maxGenerationsPerHour: number;
    maxTokensPerRequest: number;
    maxConcurrentGenerations: number;

    // Quality thresholds
    minTrustScore: number;
    autoApproveThreshold: number;
    requireMedicalReview: boolean;

    // Review settings
    reviewStages: Array<{
        name: string;
        required: boolean;
        assigneePool: number[];
        slaHours: number;
    }> ;

    // Hallucination detection
    hallucinationChecks: string[];
    autoRejectOnCriticalHallucination: boolean;

    // Cost controls
    maxMonthlyBudgetUsd: number;
    alertAtBudgetPercent: number;

    // Retention
    auditRetentionDays: number;
    generationRetentionDays: number;
    immutableStorage: boolean;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function calculateTrustScore(components: TrustScore['components']): number {
    const weights = {
        modelReliability: 0.15,
        promptQuality: 0.15,
        outputQuality: 0.25,
        hallucinationRisk: 0.20,
        humanVerification: 0.15,
        medicalAccuracy: 0.05,
        historicalPerformance: 0.05,
    };

    let score = 0;
    for (const [key, weight] of Object.entries(weights)) {
        const componentKey = key as keyof typeof components;
        score += (components[componentKey] || 0) * weight;
    }

    return Math.round(score);
}

export function getTrustTier(score: number): TrustScore['tier'] {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    if (score >= 40) return 'poor';
    return 'untrusted';
}

export function requiresMedicalReview(contentType: AiContentType): boolean {
    const medicalTypes: AiContentType[] = [
        'procedure_description',
        'faq_content',
        'content_variant',
    ];
    return medicalTypes.includes(contentType);
}

export function canAutoApprove(trustScore: number, config: AiGovernanceConfig): boolean {
    return trustScore >= config.autoApproveThreshold && !config.requireMedicalReview;
}
