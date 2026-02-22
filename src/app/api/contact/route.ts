import { NextRequest } from 'next/server';
import { query, success, error } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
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
        console.error('Error processing contact form:', e);
        return error('Failed to send message', 500);
    }
}
