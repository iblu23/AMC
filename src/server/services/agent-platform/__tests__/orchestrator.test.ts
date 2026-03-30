import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    getAgentPlatformEnvironment,
    orchestrateAgentTask,
    planAgentTask,
    resetAgentPlatformRuntime,
} from '..';

const originalEnv = { ...process.env };

describe('agent-platform orchestrator', () => {
    beforeEach(() => {
        resetAgentPlatformRuntime();
        vi.restoreAllMocks();
        process.env = { ...originalEnv };
    });

    afterEach(() => {
        process.env = { ...originalEnv };
    });

    it('reports all required agents in the environment snapshot', () => {
        const environment = getAgentPlatformEnvironment();

        expect(environment.agents.map((agent) => agent.role)).toEqual([
            'planner',
            'researcher',
            'knowledge',
            'executor',
            'reviewer',
            'memory',
            'monitor',
        ]);
        expect(environment.rules.length).toBeGreaterThanOrEqual(8);
        expect(environment.operationalReady).toBe(true);
    });

    it('decomposes a mixed marketing and RAG task into a workflow graph', () => {
        const plan = planAgentTask({
            task: 'Build a marketing RAG workflow for premium consultation lead handling',
            executionMode: 'plan_only',
        });

        expect(plan.inferredDomain).toBe('rag');
        expect(plan.steps).toHaveLength(7);
        expect(plan.steps[0]?.assignedTo).toBe('planner');
        expect(plan.steps.some((step) => step.assignedTo === 'reviewer')).toBe(true);
    });

    it('executes registered automation actions when a connector is configured', async () => {
        process.env.N8N_WEBHOOK_URL = 'https://example.test/n8n';
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                new Response(JSON.stringify({ ok: true }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                })
            )
        );

        const result = await orchestrateAgentTask({
            task: 'Trigger the lead qualification workflow',
            executionMode: 'execute',
            sourceInputs: [
                {
                    title: 'n8n Docs',
                    url: 'https://docs.n8n.io/',
                    type: 'official_doc',
                    retrievedAt: new Date().toISOString(),
                },
            ],
            automationActions: [
                {
                    provider: 'n8n',
                    type: 'webhook',
                    operation: 'lead_qualification',
                    payload: { workflowId: 'lead-qualification' },
                },
            ],
        });

        expect(result.execution.actions[0]?.status).toBe('completed');
        expect(result.review.decision).toBe('approved');
        expect(result.messages.some((message) => message.type === 'execution_completed')).toBe(
            true
        );
    });

    it('requires revision when strict source validation is enabled but sources are rejected', async () => {
        const result = await orchestrateAgentTask({
            task: 'Audit a payment automation stack',
            executionMode: 'plan_only',
            strictSourceValidation: true,
            sourceInputs: [
                {
                    title: 'Untrusted blog',
                    url: 'http://example.com/blog',
                    type: 'article',
                },
            ],
        });

        expect(result.review.decision).toBe('needs_revision');
        expect(result.review.findings).toContain(
            'One or more sources were rejected during validation.'
        );
    });
});
