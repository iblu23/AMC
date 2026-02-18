import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const consentSchema = z.object({
    sessionId: z.string().min(1).max(128),
    consents: z.array(
        z.object({
            type: z.enum(['functional', 'analytics', 'medicalData', 'marketing']),
            granted: z.boolean(),
        })
    ),
    version: z.string().default('1.0'),
});

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const data = consentSchema.parse(body);

        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
        const userAgent = req.headers.get('user-agent') || null;

        const records = data.consents.map((c) => ({
            sessionId: data.sessionId,
            consentType: c.type,
            granted: c.granted,
            ip,
            userAgent,
            consentText: `GDPR consent banner v${data.version} — ${c.type}: ${c.granted ? 'granted' : 'denied'}`,
            version: data.version,
        }));

        await prisma.$transaction(
            records.map((record) => prisma.consentRecord.create({ data: record }))
        );

        return NextResponse.json({ success: true });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation failed', details: error.errors },
                { status: 400 }
            );
        }
        console.error('[CONSENT] Error saving consent:', error);
        return NextResponse.json({ error: 'Failed to save consent' }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    const sessionId = req.nextUrl.searchParams.get('sessionId');
    if (!sessionId) {
        return NextResponse.json({ error: 'sessionId required' }, { status: 400 });
    }

    const records = await prisma.consentRecord.findMany({
        where: { sessionId, revokedAt: null },
        orderBy: { grantedAt: 'desc' },
    });

    const latest: Record<string, boolean> = {};
    for (const record of records) {
        if (!(record.consentType in latest)) {
            latest[record.consentType] = record.granted;
        }
    }

    return NextResponse.json({ consents: latest });
}
