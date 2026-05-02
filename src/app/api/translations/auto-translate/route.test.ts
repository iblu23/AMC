import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

// ── Hoist mock refs so vi.mock factories can reference them ──────────────────
const {
    queryMock,
    requireTranslationPermissionMock,
    getChatbotConfigMock,
    callHuggingFaceChatMock,
    collectHuggingFaceApiKeysMock,
    extractJsonPayloadMock,
    resolveHuggingFaceModelMock,
    validateTranslationQualityMock,
    detectAutoTranslatedContentMock,
    generateLocalizedSlugMock,
    normalizeLocaleMetadataMock,
    upsertContentTranslationMock,
    revalidatePathMock,
} = vi.hoisted(() => ({
    queryMock: vi.fn(),
    requireTranslationPermissionMock: vi.fn(),
    getChatbotConfigMock: vi.fn(),
    callHuggingFaceChatMock: vi.fn(),
    collectHuggingFaceApiKeysMock: vi.fn(),
    extractJsonPayloadMock: vi.fn(),
    resolveHuggingFaceModelMock: vi.fn(),
    validateTranslationQualityMock: vi.fn(),
    detectAutoTranslatedContentMock: vi.fn(),
    generateLocalizedSlugMock: vi.fn(),
    normalizeLocaleMetadataMock: vi.fn(),
    upsertContentTranslationMock: vi.fn(),
    revalidatePathMock: vi.fn(),
}));

// ── Module mocks ─────────────────────────────────────────────────────────────

vi.mock('@/db/drizzle', () => ({ query: queryMock }));
vi.mock('@/lib/logger', () => ({ log: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));
vi.mock('next/cache', () => ({ revalidatePath: revalidatePathMock }));
vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling: (handler: (req: NextRequest) => Promise<Response>) => handler,
}));
vi.mock('../auth', () => ({
    requireTranslationPermission: requireTranslationPermissionMock,
    TRANSLATION_PERMISSIONS: { READ: 'read', WRITE: 'write' },
}));
vi.mock('@/ai/huggingface', () => ({
    DEFAULT_HUGGINGFACE_MODEL: 'mistralai/Mistral-7B-Instruct-v0.3',
    callHuggingFaceChat: callHuggingFaceChatMock,
    collectHuggingFaceApiKeys: collectHuggingFaceApiKeysMock,
    extractJsonPayload: extractJsonPayloadMock,
    resolveHuggingFaceModel: resolveHuggingFaceModelMock,
}));
vi.mock('@/server/services/chatbot', () => ({ getChatbotConfig: getChatbotConfigMock }));
vi.mock('@/server/services/translationIntegrityService', () => ({
    validateTranslationQuality: validateTranslationQualityMock,
    detectAutoTranslatedContent: detectAutoTranslatedContentMock,
    generateLocalizedSlug: generateLocalizedSlugMock,
    normalizeLocaleMetadata: normalizeLocaleMetadataMock,
}));
vi.mock('../_lib/upsertContentTranslation', () => ({
    upsertContentTranslation: upsertContentTranslationMock,
}));

// ── Helpers ─────────────────────────────────────────────────────────────────

function makeRequest(body: unknown): NextRequest {
    return new NextRequest('http://localhost/api/translations/auto-translate', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json' },
    });
}

// ── Setup ───────────────────────────────────────────────────────────────────

beforeEach(() => {
    // Reset mock implementations (not just call history) to prevent leakage
    vi.resetAllMocks();

    // Default auth: allowed
    requireTranslationPermissionMock.mockResolvedValue({
        allowed: true,
        user: { id: 1, email: 'admin@test.com', role: 'admin' },
    });

    // Default chatbot config: null (falls back to collectHuggingFaceApiKeys)
    getChatbotConfigMock.mockResolvedValue(null);

    // Default HF keys: one valid key
    collectHuggingFaceApiKeysMock.mockReturnValue(['test-api-key']);

    // Default HF helpers
    extractJsonPayloadMock.mockImplementation((text: string) => {
        try {
            return JSON.parse(text);
        } catch {
            return null;
        }
    });
    resolveHuggingFaceModelMock.mockReturnValue('mistralai/Mistral-7B-Instruct-v0.3');

    // Default quality validation: pass
    validateTranslationQualityMock.mockReturnValue({
        isValid: true,
        issues: [],
        linguisticScore: 90,
        culturalScore: 90,
    });
    detectAutoTranslatedContentMock.mockReturnValue({
        autoTranslated: true,
        confidence: 95,
        reasons: [],
    });
    generateLocalizedSlugMock.mockReturnValue({ slug: null, encodedSlug: null });
    normalizeLocaleMetadataMock.mockImplementation((lang: string) => ({
        locale: lang === 'en' ? 'en-GB' : lang === 'de' ? 'de-DE' : 'pl-PL',
        isRtl: false,
    }));

    // Default HF: returns translated JSON for a core procedure field
    callHuggingFaceChatMock.mockResolvedValue(
        JSON.stringify({ about_procedure: 'About procedure EN' })
    );
    upsertContentTranslationMock.mockResolvedValue(undefined);
});

// ── Tests ────────────────────────────────────────────────────────────────────

describe('POST /api/translations/auto-translate', () => {
    describe('request validation', () => {
        it('returns 400 when required fields missing', async () => {
            const { POST } = await import('./route');
            const res = await POST(makeRequest({ entityType: 'procedures', entityId: 1 }));
            const json = await res.json();
            expect(res.status).toBe(400);
            expect(json.success).toBe(false);
        });

        it('returns 400 for unknown entityType', async () => {
            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'unknown_entity',
                    entityId: 1,
                    sourceLang: 'pl',
                    fields: { name: 'Test' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(400);
            expect(json.error).toMatch(/Unknown entity type/);
        });

        it('returns 400 when provided fields are all non-translatable', async () => {
            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 5,
                    sourceLang: 'pl',
                    fields: { non_existent_field: 'Some value', another_bad_field: 'Value' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(400);
            expect(json.error).toMatch(/No translatable fields/);
        });
    });

    describe('HuggingFace key gate', () => {
        it('returns 503 when no HF API keys are configured', async () => {
            collectHuggingFaceApiKeysMock.mockReturnValue([]);

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 1,
                    sourceLang: 'pl',
                    fields: { name: 'Procedura' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(503);
            expect(json.error).toMatch(/Hugging Face API key not configured/);
        });
    });

    describe('isAllowedTranslatableField — procedures core fields (root-cause fix)', () => {
        const PROCEDURE_CORE_FIELDS = [
            'name',
            'description',
            'about_procedure',
            'indications',
            'effects',
            'procedure_course',
            'preparation_for_procedure',
            'convalescence',
        ];

        for (const field of PROCEDURE_CORE_FIELDS) {
            it(`accepts '${field}' as a translatable procedures field`, async () => {
                callHuggingFaceChatMock.mockResolvedValue(
                    JSON.stringify({ [field]: `Translated ${field}` })
                );

                const { POST } = await import('./route');
                const res = await POST(
                    makeRequest({
                        entityType: 'procedures',
                        entityId: 10,
                        sourceLang: 'pl',
                        fields: { [field]: `Source ${field}` },
                    })
                );
                const json = await res.json();
                // If the field were filtered out, route would return 400 "No translatable fields".
                // A 200 with success:true proves the field made it past the gate.
                expect(res.status).toBe(200);
                expect(json.success).toBe(true);
                expect(upsertContentTranslationMock).toHaveBeenCalled();
            });
        }

        it('accepts dynamic section field sec__slug__body', async () => {
            callHuggingFaceChatMock.mockResolvedValue(
                JSON.stringify({ 'sec__my-section__body': 'Section body EN' })
            );

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 10,
                    sourceLang: 'pl',
                    fields: { 'sec__my-section__body': 'Treść sekcji' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
        });

        it('accepts dynamic section FAQ field sec__slug__faq_0__q', async () => {
            callHuggingFaceChatMock.mockResolvedValue(
                JSON.stringify({ 'sec__sec-name__faq_0__q': 'FAQ question EN' })
            );

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 11,
                    sourceLang: 'pl',
                    fields: { 'sec__sec-name__faq_0__q': 'Pytanie FAQ' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
        });

        it('rejects an unrelated dynamic field that does not match patterns', async () => {
            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 12,
                    sourceLang: 'pl',
                    fields: { __hack__field: 'Malicious value' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(400);
            expect(json.error).toMatch(/No translatable fields/);
        });
    });

    describe('successful end-to-end translation', () => {
        it('translates about_procedure and returns persisted result', async () => {
            callHuggingFaceChatMock.mockResolvedValue(
                JSON.stringify({ about_procedure: 'About the procedure in English' })
            );

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 42,
                    sourceLang: 'pl',
                    fields: { about_procedure: 'O procedurze po polsku' },
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            // Both en and de target langs produce results
            expect(Object.keys(json.data).length).toBeGreaterThanOrEqual(1);
            // upsert was called for at least one lang/field
            expect(upsertContentTranslationMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    entity_type: 'procedures',
                    entity_id: 42,
                    field_name: 'about_procedure',
                    auto_translated: 1,
                    human_verified: 0,
                    translation_provider: 'huggingface',
                })
            );
        });

        it('translates multiple core procedure fields in one request', async () => {
            callHuggingFaceChatMock.mockResolvedValue(
                JSON.stringify({
                    indications: 'Indications EN',
                    effects: 'Effects EN',
                    convalescence: 'Convalescence EN',
                })
            );

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 99,
                    sourceLang: 'pl',
                    fields: {
                        indications: 'Wskazania',
                        effects: 'Efekty',
                        convalescence: 'Rekonwalescencja',
                    },
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            // 3 fields × (en + de) = 6 upsert calls at most
            expect(upsertContentTranslationMock.mock.calls.length).toBeGreaterThanOrEqual(3);
        });
    });

    describe('HuggingFace error handling', () => {
        it('records _error key for a lang when HF throws', async () => {
            let callCount = 0;
            callHuggingFaceChatMock.mockImplementation(() => {
                callCount += 1;
                // fail on first call (en), succeed on second (de)
                if (callCount === 1) {
                    throw new Error('HF upstream error');
                }
                return Promise.resolve(JSON.stringify({ about_procedure: 'About procedure DE' }));
            });

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 7,
                    sourceLang: 'pl',
                    fields: { about_procedure: 'O procedurze' },
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            // At least one lang should have an _error entry
            const hasError = Object.values(json.data as Record<string, unknown>).some(
                (v) => typeof v === 'object' && v !== null && '_error' in v
            );
            expect(hasError).toBe(true);
        });

        it('returns quality validation _error when all fields fail quality check', async () => {
            validateTranslationQualityMock.mockReturnValue({
                isValid: false,
                issues: ['too_short'],
                linguisticScore: 10,
                culturalScore: 10,
            });
            callHuggingFaceChatMock.mockResolvedValue(JSON.stringify({ about_procedure: 'X' }));

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 8,
                    sourceLang: 'pl',
                    fields: { about_procedure: 'O procedurze po polsku' },
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            // All langs should have quality error
            for (const entry of Object.values(json.data as Record<string, unknown>)) {
                expect(entry).toMatchObject({ _error: expect.any(String) });
            }
            expect(upsertContentTranslationMock).not.toHaveBeenCalled();
        });
    });

    describe('price_catalog_entries dynamic fields', () => {
        it('accepts additional_cost_label_0 pattern', async () => {
            callHuggingFaceChatMock.mockResolvedValue(
                JSON.stringify({ additional_cost_label_0: 'Anaesthesia EN' })
            );

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'price_catalog_entries',
                    entityId: 3,
                    sourceLang: 'pl',
                    fields: { additional_cost_label_0: 'Znieczulenie' },
                })
            );
            const json = await res.json();
            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
        });
    });

    // ── Root-cause-fix coverage: chunking, parallelism, partial success ───────
    describe('procedure-editor scale: chunking + parallelism + partial success', () => {
        // Build a payload roughly matching what ProcedureEditor sends for a
        // procedure with multiple structured sections — this is the shape that
        // used to time out under the old single-prompt sequential pipeline.
        function buildLargeProcedurePayload(): Record<string, string> {
            return {
                name: 'Rinoplastyka',
                description: 'Krótki opis',
                about_procedure: 'O zabiegu',
                indications: 'Wskazania',
                effects: 'Efekty',
                procedure_course: 'Przebieg',
                preparation_for_procedure: 'Przygotowanie',
                convalescence: 'Rekonwalescencja',
                seo_title: 'Tytuł SEO',
                seo_description: 'Opis SEO',
                'sec__overview__title': 'Tytuł sekcji 1',
                'sec__overview__body': 'Treść sekcji 1',
                'sec__overview__summary': 'Lead 1',
                'sec__overview__bullets': 'Punkt 1\nPunkt 2',
                'sec__safety__title': 'Tytuł sekcji 2',
                'sec__safety__body': 'Treść sekcji 2',
                'sec__safety__summary': 'Lead 2',
                'sec__safety__bullets': 'Punkt A\nPunkt B',
                'sec__faq__faq_0__q': 'Pytanie 1',
                'sec__faq__faq_0__a': 'Odpowiedź 1',
                'sec__faq__faq_1__q': 'Pytanie 2',
                'sec__faq__faq_1__a': 'Odpowiedź 2',
            };
        }

        it('chunks a large procedure payload into multiple HF calls per language', async () => {
            const fields = buildLargeProcedurePayload();
            const fieldNames = Object.keys(fields);
            // FIELDS_PER_CHUNK = 8, so 22 fields / 8 = 3 chunks per language.
            // 2 target languages (en + de) => 6 HF calls total.
            const expectedChunks = Math.ceil(fieldNames.length / 8);
            const expectedHfCalls = expectedChunks * 2;

            callHuggingFaceChatMock.mockImplementation((_apiKey, _model, messages) => {
                const userMsg = (messages as Array<{ content: string }>)[0]?.content ?? '';
                // Echo back every field name embedded in the prompt so chunks
                // are re-merged correctly downstream.
                const matches = userMsg.matchAll(/"([a-z_0-9]+)":\s*"/g);
                const reply: Record<string, string> = {};
                for (const m of matches) {
                    reply[m[1]] = `Translated ${m[1]}`;
                }
                return Promise.resolve(JSON.stringify(reply));
            });

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 100,
                    sourceLang: 'pl',
                    fields,
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            expect(callHuggingFaceChatMock).toHaveBeenCalledTimes(expectedHfCalls);
            // Both target languages should have produced merged results
            // covering all fields, proving chunks are re-assembled correctly.
            for (const lang of ['en', 'de']) {
                const langData = json.data[lang] as Record<string, string>;
                for (const fieldName of fieldNames) {
                    expect(langData[fieldName]).toBe(`Translated ${fieldName}`);
                }
            }
        });

        it('runs target languages in parallel (overlapping HF calls)', async () => {
            // Track concurrency by counting in-flight HF calls. With sequential
            // per-language behaviour the max would be 1; with parallel langs we
            // expect to observe at least 2 concurrent calls.
            let inflight = 0;
            let observedMaxInflight = 0;
            callHuggingFaceChatMock.mockImplementation(async () => {
                inflight += 1;
                observedMaxInflight = Math.max(observedMaxInflight, inflight);
                await new Promise((r) => setTimeout(r, 25));
                inflight -= 1;
                return JSON.stringify({ name: 'X' });
            });

            const { POST } = await import('./route');
            await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 200,
                    sourceLang: 'pl',
                    fields: { name: 'Rinoplastyka' },
                })
            );

            expect(observedMaxInflight).toBeGreaterThanOrEqual(2);
        });

        it('returns partial success when one language fails and the other succeeds', async () => {
            let callCount = 0;
            callHuggingFaceChatMock.mockImplementation(() => {
                callCount += 1;
                // Fail every odd-indexed call (one of the parallel langs),
                // succeed on the others.
                if (callCount % 2 === 1) {
                    return Promise.reject(new Error('Upstream HF outage'));
                }
                return Promise.resolve(JSON.stringify({ name: 'Translated name' }));
            });

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 300,
                    sourceLang: 'pl',
                    fields: { name: 'Rinoplastyka' },
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            const langs = Object.keys(json.data);
            // Exactly one language should have an _error entry, the other a name.
            const failed = langs.filter(
                (lang) =>
                    typeof json.data[lang] === 'object' &&
                    json.data[lang] !== null &&
                    '_error' in (json.data[lang] as object)
            );
            const succeeded = langs.filter(
                (lang) =>
                    typeof json.data[lang] === 'object' &&
                    json.data[lang] !== null &&
                    'name' in (json.data[lang] as Record<string, unknown>)
            );
            expect(failed.length).toBeGreaterThanOrEqual(1);
            expect(succeeded.length).toBeGreaterThanOrEqual(1);
        });

        it('honors targetLangs filter (single-language stage)', async () => {
            callHuggingFaceChatMock.mockResolvedValue(
                JSON.stringify({ name: 'Translated name' })
            );
            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 500,
                    sourceLang: 'pl',
                    fields: { name: 'Rinoplastyka' },
                    targetLangs: ['en'],
                })
            );
            const json = await res.json();
            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            // Only EN should be present — DE must be skipped entirely.
            expect(Object.keys(json.data)).toEqual(['en']);
            expect(callHuggingFaceChatMock).toHaveBeenCalledTimes(1);
        });

        it('returns 400 when targetLangs filter resolves to empty set', async () => {
            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 501,
                    sourceLang: 'pl',
                    fields: { name: 'Rinoplastyka' },
                    targetLangs: ['pl'], // source lang only → nothing to translate
                })
            );
            const json = await res.json();
            expect(res.status).toBe(400);
            expect(json.error).toMatch(/No target languages/);
        });

        it('treats the HF "Sorry, I could not generate a response." fallback as a failed call', async () => {
            // Old behaviour: tried to JSON-parse this string, surfacing a
            // confusing "Invalid JSON" error to the user. New behaviour: clean
            // failover within the existing retry budget, falling back to source.
            callHuggingFaceChatMock.mockResolvedValue('Sorry, I could not generate a response.');

            const { POST } = await import('./route');
            const res = await POST(
                makeRequest({
                    entityType: 'procedures',
                    entityId: 400,
                    sourceLang: 'pl',
                    fields: { name: 'Rinoplastyka' },
                })
            );
            const json = await res.json();

            expect(res.status).toBe(200);
            expect(json.success).toBe(true);
            for (const entry of Object.values(json.data as Record<string, unknown>)) {
                expect(entry).toMatchObject({ _error: expect.any(String) });
            }
            expect(upsertContentTranslationMock).not.toHaveBeenCalled();
        });
    });
});
