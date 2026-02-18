import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MAX_RETRIES = 2;
const TIMEOUT_MS = 30000;

const FORM_SCHEMAS: Record<string, Record<string, string>> = {
    staff: {
        name: 'Full name of the staff member',
        title: 'Professional title (e.g., Dr med., Prof.)',
        specialization: 'Medical specialization',
        bio: 'Short professional biography (2-3 sentences)',
    },
    procedure: {
        name: 'Name of the medical procedure',
        category: 'Category (e.g., Medycyna estetyczna, Chirurgia plastyczna)',
        description: 'Detailed description of the procedure',
        requirements: 'Pre-procedure requirements',
        price_text: 'Price description (e.g., od 500 PLN)',
    },
    news: {
        title: 'Article title',
        excerpt: 'Short excerpt (1-2 sentences)',
        content: 'Full article content in HTML',
    },
    service: {
        name: 'Service name',
        description: 'Service description',
        category: 'Service category',
    },
};

async function callGemini(prompt: string, retries = 0): Promise<string> {
    if (!GEMINI_API_KEY) throw new Error('Gemini API key not configured');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.1,
                        maxOutputTokens: 2048,
                        responseMimeType: 'application/json',
                    },
                }),
                signal: controller.signal,
            }
        );

        if (res.status === 429 && retries < MAX_RETRIES) {
            await new Promise((r) => setTimeout(r, 2000 * (retries + 1)));
            return callGemini(prompt, retries + 1);
        }

        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text && retries < MAX_RETRIES) return callGemini(prompt, retries + 1);
        if (!text) throw new Error('Empty response from Gemini');
        return text;
    } finally {
        clearTimeout(timeout);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const { form_type, description, language } = await request.json();

        if (!form_type || !description) {
            return errorResponse('form_type and description are required', 400);
        }

        const schema = FORM_SCHEMAS[form_type];
        if (!schema) return errorResponse(`Unknown form type: ${form_type}`, 400);

        const lang = language || 'pl';
        const prompt = `You are a medical content assistant for Art Medical Center, a luxury aesthetic medicine clinic in Szczecin, Poland.

Based on this description: "${description}"

Generate content for a "${form_type}" form in ${lang === 'pl' ? 'Polish' : lang === 'de' ? 'German' : 'English'}.

Return a JSON object with these fields:
${Object.entries(schema)
    .map(([k, v]) => `- "${k}": ${v}`)
    .join('\n')}

Use professional, luxury medical tone. Return ONLY valid JSON.`;

        const raw = await callGemini(prompt);
        const result = JSON.parse(raw);

        return successResponse(result);
    } catch (error) {
        return handleApiError(error);
    }
}
