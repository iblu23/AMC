import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

async function callGemini(prompt: string): Promise<string> {
    if (!GEMINI_API_KEY) throw new Error('Gemini API key not configured');

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 4096,
                    responseMimeType: 'application/json',
                },
            }),
        }
    );

    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const { form_type, description, fields } = await request.json();

        if (!form_type || !description) {
            return errorResponse('form_type and description are required', 400);
        }

        const fieldList = fields ? fields.join(', ') : 'all text fields';
        const prompt = `You are a medical content assistant for Art Medical Center.

Based on this description: "${description}"

Generate translations for a "${form_type}" form in three languages: Polish (pl), English (en), German (de).

Fields to translate: ${fieldList}

Return a JSON object with this structure:
{
  "pl": { ...fields in Polish },
  "en": { ...fields in English },
  "de": { ...fields in German }
}

Use professional, luxury medical tone. Return ONLY valid JSON.`;

        const raw = await callGemini(prompt);
        const result = JSON.parse(raw);

        return successResponse(result);
    } catch (error) {
        return handleApiError(error);
    }
}
