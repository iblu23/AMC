import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `contact:${clientIp}`,
        limit: 10,
        windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
        return Response.json(
            {
                success: false,
                error: 'Too many requests. Please try again later.',
            },
            {
                status: 429,
                headers: {
                    'Retry-After': String(rateLimit.retryAfterSeconds),
                },
            }
        );
    }

    try {
        const body = await request.json();
        const { name, email, subject, message, captchaToken } = body;

        if (!name || !email || !message) {
            return error('Name, email, and message are required', 400);
        }

        // Basic email validation
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return error('Invalid email address', 400);
        }

        // Store contact message in DB
        await query(
            `INSERT INTO contact_messages (name, email, subject, message, captcha_token, created_at)
             VALUES ($1, $2, $3, $4, $5, NOW())`,
            [name, email, subject || null, message, captchaToken || null]
        );

        return success({ message: 'Message sent successfully' });
    } catch (e) {
        log.error('Error processing contact form', {
            route: '/api/contact',
            error: e,
        });
        return error('Failed to send message', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
