import { log } from '@/lib/logger';
import type { IntegrationStatus, TaskPlan } from '@/domains/agent-platform';

type NativeLlmProvider = 'gpt-5-mini' | 'claude-3' | 'mistral-7b' | 'deepseek-chat';

interface NativeLlmSelection {
    provider: NativeLlmProvider;
    endpoint: string;
    apiKey: string;
}

const DEFAULT_OPENAI_ENDPOINT = 'https://api.openai.com/v1';
const DEFAULT_ANTHROPIC_ENDPOINT = 'https://api.anthropic.com/v1';
const DEFAULT_MISTRAL_ENDPOINT = 'https://api.mistral.ai/v1';
const DEFAULT_DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/v1';

function clampText(value: string, maxLength: number): string {
    return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function resolveSelection(integrations: IntegrationStatus[]): NativeLlmSelection | null {
    if (process.env.NODE_ENV === 'test') {
        return null;
    }

    const nativeLlm = integrations.find(
        (integration) =>
            integration.category === 'llm' &&
            integration.connectionMode === 'native' &&
            integration.configured
    );

    if (!nativeLlm) {
        return null;
    }

    if (nativeLlm.name === 'gpt-5-mini') {
        const apiKey = process.env.OPENAI_API_KEY?.trim();
        if (!apiKey) return null;
        return {
            provider: nativeLlm.name,
            endpoint: nativeLlm.endpoint ?? DEFAULT_OPENAI_ENDPOINT,
            apiKey,
        };
    }

    if (nativeLlm.name === 'claude-3') {
        const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
        if (!apiKey) return null;
        return {
            provider: nativeLlm.name,
            endpoint: nativeLlm.endpoint ?? DEFAULT_ANTHROPIC_ENDPOINT,
            apiKey,
        };
    }

    if (nativeLlm.name === 'mistral-7b') {
        const apiKey = process.env.MISTRAL_API_KEY?.trim();
        if (!apiKey) return null;
        return {
            provider: nativeLlm.name,
            endpoint: nativeLlm.endpoint ?? DEFAULT_MISTRAL_ENDPOINT,
            apiKey,
        };
    }

    if (nativeLlm.name === 'deepseek-chat') {
        const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
        if (!apiKey) return null;
        return {
            provider: nativeLlm.name,
            endpoint: nativeLlm.endpoint ?? DEFAULT_DEEPSEEK_ENDPOINT,
            apiKey,
        };
    }

    return null;
}

async function callOpenAi(endpoint: string, apiKey: string, system: string, user: string) {
    const response = await fetch(`${endpoint.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'gpt-5-mini',
            temperature: 0.2,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
        }),
    });

    if (!response.ok) {
        throw new Error(`OpenAI request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
    };

    return payload.choices?.[0]?.message?.content?.trim() ?? '';
}

async function callAnthropic(endpoint: string, apiKey: string, system: string, user: string) {
    const response = await fetch(`${endpoint.replace(/\/$/, '')}/messages`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
            model: 'claude-3-5-sonnet-latest',
            max_tokens: 300,
            temperature: 0.2,
            system,
            messages: [{ role: 'user', content: user }],
        }),
    });

    if (!response.ok) {
        throw new Error(`Anthropic request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
        content?: Array<{ type?: string; text?: string }>;
    };

    return payload.content?.find((item) => item.type === 'text')?.text?.trim() ?? '';
}

async function callDeepSeek(endpoint: string, apiKey: string, system: string, user: string) {
    const response = await fetch(`${endpoint.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'deepseek-chat',
            temperature: 0.2,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
        }),
    });

    if (!response.ok) {
        throw new Error(`DeepSeek request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
    };

    return payload.choices?.[0]?.message?.content?.trim() ?? '';
}

async function callMistral(endpoint: string, apiKey: string, system: string, user: string) {
    const response = await fetch(`${endpoint.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'open-mistral-7b',
            temperature: 0.2,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
        }),
    });

    if (!response.ok) {
        throw new Error(`Mistral request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
    };

    return payload.choices?.[0]?.message?.content?.trim() ?? '';
}

async function callNativeProvider(selection: NativeLlmSelection, system: string, user: string) {
    if (selection.provider === 'gpt-5-mini') {
        return callOpenAi(selection.endpoint, selection.apiKey, system, user);
    }
    if (selection.provider === 'claude-3') {
        return callAnthropic(selection.endpoint, selection.apiKey, system, user);
    }
    if (selection.provider === 'deepseek-chat') {
        return callDeepSeek(selection.endpoint, selection.apiKey, system, user);
    }
    return callMistral(selection.endpoint, selection.apiKey, system, user);
}

export async function generatePlannerNarrative(
    task: string,
    plan: TaskPlan,
    integrations: IntegrationStatus[]
): Promise<string | null> {
    const selection = resolveSelection(integrations);
    if (!selection) {
        return null;
    }

    const system =
        'You are a workflow planner. Produce a concise two-sentence execution brief. Mention the main dependency chain and the highest-value first action. Do not use bullets or markdown.';
    const user = JSON.stringify({
        task,
        inferredDomain: plan.inferredDomain,
        steps: plan.steps.map((step) => ({
            title: step.title,
            assignedTo: step.assignedTo,
            dependsOn: step.dependsOn,
        })),
    });

    try {
        const reply = await callNativeProvider(selection, system, user);
        return clampText(reply, 600) || null;
    } catch (error) {
        log.warn('Native planner narrative generation failed', {
            route: '/api/ai/agents',
            provider: selection.provider,
            error,
        });
        return null;
    }
}

export async function generateReviewNarrative(
    task: string,
    findings: string[],
    decision: 'approved' | 'needs_revision',
    integrations: IntegrationStatus[]
): Promise<string | null> {
    const selection = resolveSelection(integrations);
    if (!selection) {
        return null;
    }

    const system =
        'You are a reviewer. Produce a concise approval note in one or two sentences. State whether the run is approved and summarize the most important reason.';
    const user = JSON.stringify({ task, decision, findings });

    try {
        const reply = await callNativeProvider(selection, system, user);
        return clampText(reply, 500) || null;
    } catch (error) {
        log.warn('Native review narrative generation failed', {
            route: '/api/ai/agents',
            provider: selection.provider,
            error,
        });
        return null;
    }
}
