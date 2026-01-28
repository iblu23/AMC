import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

// Simple in-memory rate limiting (for production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 60 * 1000; // 60 seconds
const MAX_REQUESTS = 3;

function getRateLimitKey(req: VercelRequest): string {
    // Use IP address for rate limiting
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
        typeof forwarded === 'string'
            ? forwarded.split(',')[0].trim()
            : req.socket.remoteAddress || 'unknown';
    return ip;
}

function createTransporter() {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
        throw new Error('SMTP configuration missing');
    }

    return nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        secure: Number(SMTP_PORT) === 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS,
        },
    });
}

function checkRateLimit(key: string): { allowed: boolean; remaining: number } {
    const now = Date.now();
    const record = rateLimitMap.get(key);

    if (!record || now > record.resetTime) {
        // New window
        rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
        return { allowed: true, remaining: MAX_REQUESTS - 1 };
    }

    if (record.count >= MAX_REQUESTS) {
        return { allowed: false, remaining: 0 };
    }

    record.count++;
    return { allowed: true, remaining: MAX_REQUESTS - record.count };
}

// Verify hCaptcha token
async function verifyHCaptcha(token: string): Promise<boolean> {
    const secret = process.env.HCAPTCHA_SECRET_KEY;

    if (!secret) {
        console.error('HCAPTCHA_SECRET_KEY not configured');
        return false;
    }

    try {
        const response = await fetch('https://hcaptcha.com/siteverify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: `response=${token}&secret=${secret}`,
        });

        const data = await response.json();
        return data.success === true;
    } catch (error) {
        console.error('hCaptcha verification error:', error);
        return false;
    }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');

    // Handle preflight
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // Only allow POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Rate limiting
    const rateLimitKey = getRateLimitKey(req);
    const { allowed, remaining } = checkRateLimit(rateLimitKey);

    res.setHeader('X-RateLimit-Limit', MAX_REQUESTS.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());

    if (!allowed) {
        return res.status(429).json({
            error: 'Too many requests. Please try again later.',
            retryAfter: 60,
        });
    }

    try {
        const { name, email, subject, message, captchaToken } = req.body;

        // Validate required fields
        if (!name || !email || !subject || !message || !captchaToken) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Validate field lengths
        if (
            name.length > 100 ||
            email.length > 254 ||
            subject.length > 200 ||
            message.length > 2000
        ) {
            return res.status(400).json({ error: 'Input too long' });
        }

        // Verify hCaptcha
        const captchaValid = await verifyHCaptcha(captchaToken);
        if (!captchaValid) {
            return res.status(400).json({ error: 'Invalid CAPTCHA' });
        }

        // Email validation regex
        const emailRegex =
            /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        const transporter = createTransporter();
        const contactRecipient = process.env.CONTACT_EMAIL || 'recepcja@artmedicalcenter.pl';
        const fromAddress = process.env.SMTP_FROM || `AMC Website <${process.env.SMTP_USER}>`;

        const timestamp = new Date().toISOString();
        const subjectLine = `Nowe zapytanie: ${subject}`;

        const textBody = [
            'Nowe zapytanie z formularza kontaktowego:',
            `Imię i nazwisko: ${name}`,
            `Email: ${email}`,
            `Temat: ${subject}`,
            `Wysłano: ${timestamp}`,
            '',
            'Wiadomość:',
            message,
        ].join('\n');

        const htmlBody = `
            <h2>Nowe zapytanie z formularza kontaktowego</h2>
            <p><strong>Imię i nazwisko:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Temat:</strong> ${subject}</p>
            <p><strong>Wysłano:</strong> ${timestamp}</p>
            <hr />
            <p><strong>Wiadomość:</strong></p>
            <p style="white-space: pre-line;">${message}</p>
        `;

        await transporter.sendMail({
            from: fromAddress,
            to: contactRecipient,
            replyTo: email,
            subject: subjectLine,
            text: textBody,
            html: htmlBody,
        });

        return res.status(200).json({
            success: true,
            message: 'Form submitted successfully',
        });
    } catch (error) {
        console.error('Contact form error:', error);

        // Report to Sentry if configured
        if (process.env.SENTRY_DSN) {
            // Sentry.captureException(error);
        }

        return res.status(500).json({
            error: 'Internal server error. Please try again later.',
        });
    }
}
