/**
 * SEO Command Center v3 — AI Schema Generator
 *
 * Generates a JSON-LD schema from a natural-language description or a template.
 *
 * @route POST /api/admin/seo-command-center-v3/schemas/generate
 */

import { NextRequest } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { schemaRegistry } from '@/features/seo/services/schemaRegistry';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import type { SchemaType, SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/schemas/generate';

const GEMINI_MODEL = 'gemini-2.0-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 30_000;

async function generateWithGemini(prompt: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const res = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { maxOutputTokens: 2048, temperature: 0.1 },
            }),
            signal: controller.signal,
        });
        if (!res.ok) {
            const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
            throw new Error(`Gemini ${res.status}: ${body.error?.message ?? res.statusText}`);
        }
        const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    } finally {
        clearTimeout(timer);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json() as {
            schemaType: SchemaType;
            context: string;
            locale: SupportedLocale;
            templateId?: string;
            pageKey?: string;
            pageName?: string;
        };

        if (!body.schemaType) {
            return error('schemaType is required', 400);
        }

        const template = body.templateId
            ? schemaRegistry.getTemplateById(body.templateId)
            : schemaRegistry.getAllTemplates().find((t) => t.type === body.schemaType);

        const templateHint = template
            ? `Use this template structure as a starting point:\n${JSON.stringify(template.templateJson, null, 2)}`
            : '';

        const prompt = [
            'You are an expert in Schema.org structured data for luxury medical aesthetic clinics.',
            `Generate a complete, valid JSON-LD schema of type "${body.schemaType}" for Art Medical Center (AMC), a luxury aesthetic clinic in Szczecin, Poland.`,
            body.pageName ? `This schema is for the page: "${body.pageName}".` : '',
            body.context ? `Additional context: ${body.context}` : '',
            templateHint,
            '',
            'Requirements:',
            '- Use @context: "https://schema.org"',
            '- Include @id anchors using "https://artmedicalcenter.pl/#..."',
            '- Medical E-E-A-T signals: credentials, specialties, affiliations where applicable',
            '- Do not guarantee outcomes or make unsupported medical claims',
            '- Output ONLY valid JSON — no markdown fences, no explanation',
        ].filter(Boolean).join('\n');

        const raw = await generateWithGemini(prompt).catch(async (err) => {
            log.warn('Gemini schema generation failed', { error: err });
            return null;
        });

        if (!raw) {
            return error('AI generation unavailable — configure GEMINI_API_KEY', 503);
        }

        const cleaned = raw.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();

        let parsed: Record<string, unknown>;
        try {
            parsed = JSON.parse(cleaned) as Record<string, unknown>;
        } catch {
            log.warn('AI returned invalid JSON for schema generation', { raw: raw.slice(0, 300) });
            return error('AI returned invalid JSON', 422);
        }

        const validation = schemaRegistry.validateSchemaJson(cleaned);

        log.info('AI schema generated', {
            route: ROUTE,
            adminId: auth.user?.id,
            schemaType: body.schemaType,
            validationScore: validation.score,
        });

        return success({
            jsonLd: parsed,
            rawJson: JSON.stringify(parsed, null, 2),
            validation,
            aiGenerated: true,
        });
    } catch (e) {
        log.error('Failed to generate schema', { route: ROUTE, error: e });
        return error('Failed to generate schema', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
