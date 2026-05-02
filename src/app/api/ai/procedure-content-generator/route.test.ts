import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

import { PROCEDURE_FAQ_AI_SYSTEM_PROMPT } from '@/features/procedures/procedureFaqAiSystemPrompt';

/** Minimum unique FAQs required by admin Phase 5 UX (see ProcedureEditor + faqModule). */
const MIN_FAQ_ITEMS = 3;

const callHuggingFaceWithRetriesMock = vi.fn();
const getHuggingFaceApiKeyMock = vi.fn();

vi.mock('@/lib/logger', () => ({ log: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));
vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling:
        <T extends (req: NextRequest, ctx?: unknown) => Promise<Response>>(
            handler: T,
            _options?: { route: string }
        ) =>
            handler,
}));

vi.mock('../auth', () => ({
    requireSettingsAdmin: vi.fn(async () => ({
        allowed: true as const,
        user: { id: 1, email: 'admin@test.com', role: 'admin' as const },
    })),
}));

vi.mock('../huggingface', () => ({
    callHuggingFaceWithRetries: callHuggingFaceWithRetriesMock,
    getHuggingFaceApiKey: getHuggingFaceApiKeyMock,
    HuggingFaceError: class HuggingFaceError extends Error {
        code = 'api_error';
    },
}));

describe('procedure-content-generator POST phase5-faqs', () => {
    beforeEach(() => {
        callHuggingFaceWithRetriesMock.mockReset();
        getHuggingFaceApiKeyMock.mockReset();
        getHuggingFaceApiKeyMock.mockResolvedValue('test-api-key');
    });

    function makeFaqsFixture(): Array<Record<string, unknown>> {
        const filler = `${'word '.repeat(45).trim()} individual results may vary`;
        const basePath = '/pl/zabiegi/rhinoplasty';
        const rows = [
            'What does rhinoplasty involve?',
            'Who is typically a candidate?',
            'How should I prepare for surgery?',
            'What recovery and aftercare apply?',
            'What are realistic risks?',
            'What results can patients expect?',
            'How are anesthesia and discomfort managed?',
            'When will outcomes become visible?',
            'How is treatment personalized?',
        ];
        return rows.map((q, index) => ({
            question: q,
            answer: filler,
            keywords: ['rhinoplasty', `topic-${index}`],
            intent: 'informational',
            difficultyScore: 40 + index,
            internalLinks: [basePath, '/kontakt'],
            urlSlug: `faq-${index}`,
        }));
    }

    function makePhase5Body(overrides: Record<string, unknown> = {}) {
        return {
            mode: 'phase5-faqs',
            locale: 'pl',
            pageTopic: 'Rhinoplasty',
            prompts: {
                prompt10008: '',
            },
            faqInput: {
                topic: 'Rhinoplasty',
                locale: 'pl',
                tone: 'Calm, precise, premium',
                seedKeywords: ['nose reshaping'],
                existingQuestions: [],
                targetPagePath: '/pl/zabiegi/rhinoplasty',
                constraints: '',
            },
            faqClinicContext: {
                pricingSummary: 'Indicative from 15 000 PLN; final quote after consultation.',
                /** Deliberately noisy — must not appear in HF user prompt (names deprecated for FAQs). */
                surgeonsSummary: 'Dr Placeholder Name — must not leak into prompt',
            },
            ...overrides,
        };
    }

    it('passes FAQ system prompt and user task to HF, then returns normalized FAQs', async () => {
        callHuggingFaceWithRetriesMock.mockResolvedValue(makeFaqsFixture());

        const { POST } = await import('./route');
        const res = await POST(
            new NextRequest('http://localhost/api/ai/procedure-content-generator', {
                method: 'POST',
                body: JSON.stringify(makePhase5Body()),
                headers: { 'Content-Type': 'application/json' },
            })
        );

        expect(res.ok).toBe(true);
        const body = (await res.json()) as {
            success: boolean;
            data?: { faqs?: Array<{ question: string; answer: string }> };
        };

        expect(body.success).toBe(true);
        expect(body.data?.faqs?.length).toBeGreaterThanOrEqual(MIN_FAQ_ITEMS);

        expect(callHuggingFaceWithRetriesMock).toHaveBeenCalledTimes(1);
        const [apiKeyArg, userPromptArg, cfg] = callHuggingFaceWithRetriesMock.mock.calls[0];

        expect(apiKeyArg).toBe('test-api-key');
        expect(cfg?.systemPrompt).toBe(PROCEDURE_FAQ_AI_SYSTEM_PROMPT);
        expect(cfg?.temperature).toBe(0.35);
        expect(typeof userPromptArg).toBe('string');
        expect(userPromptArg).toContain('Procedure name (primary): Rhinoplasty');
        expect(userPromptArg).toContain('Technical integration requirements');
        expect(userPromptArg).toContain('15 000 PLN');
        expect(userPromptArg).toContain('Art Medical Center');
        expect(userPromptArg).toContain('Branding (mandatory');
        expect(userPromptArg).not.toContain('Placeholder Name');

        /** Normalized FAQs must satisfy minimum word counts for validation. */
        for (const item of body.data!.faqs ?? []) {
            const words = item.answer.trim().split(/\s+/).filter(Boolean).length;
            expect(words).toBeGreaterThanOrEqual(40);
        }
    });
});
