import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_WINDOW = 60 * 1000;
const MAX_REQUESTS = 3;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_SUBJECT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 2000;
const MIN_MESSAGE_LENGTH = 10;

function getRateLimitKey(req: VercelRequest): string {
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
        typeof forwarded === 'string'
            ? forwarded.split(',')[0].trim()
            : req.socket.remoteAddress || 'unknown';
    return `ip:${ip}`;
}

function sanitizeInput(input: string): string {
    return input
        .trim()
        .replace(/[<>"'`]/g, '')
        .replace(/\s+/g, ' ');
}

function isValidEmail(email: string): boolean {
    const emailRegex =
        /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email) && email.length <= MAX_EMAIL_LENGTH;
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

async function verifyHCaptcha(token: string, remoteIp?: string): Promise<boolean> {
    const secret = process.env.HCAPTCHA_SECRET_KEY;

    if (!secret) {
        console.error('HCAPTCHA_SECRET_KEY not configured');
        return false;
    }

    if (!token || typeof token !== 'string' || token.length > 2000) {
        return false;
    }

    try {
        const params = new URLSearchParams({
            response: token,
            secret: secret,
            ...(remoteIp && { remoteip: remoteIp }),
        });

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch('https://hcaptcha.com/siteverify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.success === true;
    } catch (error) {
        console.error('hCaptcha verification error:', error);
        return false;
    }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const allowedOrigin = process.env.ALLOWED_ORIGIN || 'https://artmedicalcenter.pl';
    const origin = req.headers.origin || '';

    if (origin === allowedOrigin || process.env.NODE_ENV === 'development') {
        res.setHeader('Access-Control-Allow-Origin', origin || allowedOrigin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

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

        if (!name || !email || !subject || !message || !captchaToken) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof subject !== 'string' ||
            typeof message !== 'string' ||
            typeof captchaToken !== 'string'
        ) {
            return res.status(400).json({ error: 'Invalid field types' });
        }

        const sanitizedName = sanitizeInput(name);
        const sanitizedEmail = sanitizeInput(email.toLowerCase());
        const sanitizedSubject = sanitizeInput(subject);
        const sanitizedMessage = sanitizeInput(message);

        if (
            sanitizedName.length < 2 ||
            sanitizedName.length > MAX_NAME_LENGTH ||
            sanitizedEmail.length > MAX_EMAIL_LENGTH ||
            sanitizedSubject.length < 2 ||
            sanitizedSubject.length > MAX_SUBJECT_LENGTH ||
            sanitizedMessage.length < MIN_MESSAGE_LENGTH ||
            sanitizedMessage.length > MAX_MESSAGE_LENGTH
        ) {
            return res.status(400).json({ error: 'Invalid input length' });
        }

        if (!isValidEmail(sanitizedEmail)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        const forwarded = req.headers['x-forwarded-for'];
        const remoteIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : undefined;

        const captchaValid = await verifyHCaptcha(captchaToken, remoteIp);
        if (!captchaValid) {
            return res.status(400).json({ error: 'Invalid CAPTCHA' });
        }

        const transporter = createTransporter();
        const contactRecipient = process.env.CONTACT_EMAIL || 'recepcja@artmedicalcenter.pl';
        const fromAddress = process.env.SMTP_FROM || `AMC Website <${process.env.SMTP_USER}>`;

        const timestamp = new Date().toISOString();
        const subjectLine = `Nowe zapytanie: ${sanitizedSubject}`;

        const escapeHtml = (text: string) => {
            const map: Record<string, string> = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;',
            };
            return text.replace(/[&<>"']/g, (m) => map[m]);
        };

        const textBody = [
            'Nowe zapytanie z formularza kontaktowego:',
            `Imię i nazwisko: ${sanitizedName}`,
            `Email: ${sanitizedEmail}`,
            `Temat: ${sanitizedSubject}`,
            `Wysłano: ${timestamp}`,
            '',
            'Wiadomość:',
            sanitizedMessage,
        ].join('\n');

        const htmlBody = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <h2 style="color: #6e6185;">Nowe zapytanie z formularza kontaktowego</h2>
                <p><strong>Imię i nazwisko:</strong> ${escapeHtml(sanitizedName)}</p>
                <p><strong>Email:</strong> ${escapeHtml(sanitizedEmail)}</p>
                <p><strong>Temat:</strong> ${escapeHtml(sanitizedSubject)}</p>
                <p><strong>Wysłano:</strong> ${timestamp}</p>
                <hr style="border: 1px solid #ddd;" />
                <p><strong>Wiadomość:</strong></p>
                <p style="white-space: pre-line;">${escapeHtml(sanitizedMessage)}</p>
            </body>
            </html>
        `;

        await transporter.sendMail({
            from: fromAddress,
            to: contactRecipient,
            replyTo: sanitizedEmail,
            subject: subjectLine,
            text: textBody,
            html: htmlBody,
            headers: {
                'X-Mailer': 'AMC Contact Form',
                'X-Priority': '3',
            },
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
