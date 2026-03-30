import { z } from 'zod';
import {
    ACTION_TYPES,
    EXECUTION_MODES,
    REGISTERED_INTEGRATIONS,
    SOURCE_TYPES,
    TASK_DOMAINS,
    TASK_PRIORITIES,
} from '../types';

export const sourceInputSchema = z.object({
    id: z.string().trim().max(128).optional(),
    title: z.string().trim().min(1).max(240),
    url: z.string().trim().url().max(2048),
    type: z.enum(SOURCE_TYPES),
    provider: z.string().trim().max(120).optional(),
    retrievedAt: z.string().trim().datetime().optional(),
});

export const automationActionSchema = z.object({
    id: z.string().trim().max(128).optional(),
    provider: z.enum(REGISTERED_INTEGRATIONS),
    type: z.enum(ACTION_TYPES),
    operation: z.string().trim().min(1).max(160),
    payload: z.record(z.string(), z.unknown()).optional(),
    timeoutMs: z.number().int().min(1000).max(120000).optional(),
    requireApproval: z.boolean().optional(),
});

export const agentTaskRequestSchema = z.object({
    task: z.string().trim().min(1).max(4000),
    objective: z.string().trim().max(1000).optional(),
    domain: z.enum(TASK_DOMAINS).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    executionMode: z.enum(EXECUTION_MODES).optional(),
    requireHumanReview: z.boolean().optional(),
    strictSourceValidation: z.boolean().optional(),
    sessionId: z.string().trim().max(128).optional(),
    sourceInputs: z.array(sourceInputSchema).max(20).optional(),
    automationActions: z.array(automationActionSchema).max(20).optional(),
    metadata: z.record(z.string(), z.string().max(500)).optional(),
});

export type AgentTaskRequestInput = z.infer<typeof agentTaskRequestSchema>;
