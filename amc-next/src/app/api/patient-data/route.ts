import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { encryptJson, decryptJson } from '@/lib/encryption';
import { auditLog, auditCritical } from '@/lib/audit';
import { checkRateLimit, getRateLimitHeaders, isRateLimitConfigured } from '@/lib/rate-limit';

const createPatientDataSchema = z.object({
    patientId: z.number().int().positive(),
    dataType: z.enum(['medical_history', 'notes', 'documents', 'lab_results', 'prescriptions']),
    data: z.record(z.unknown()),
});

async function getAuthContext(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) return null;
    const user = await currentUser();
    return {
        userId,
        userEmail: user?.emailAddresses?.[0]?.emailAddress || null,
        userRole: (user?.publicMetadata?.role as string) || 'patient',
        ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
    };
}

export async function POST(req: NextRequest) {
    // 1. Rate limit
    if (isRateLimitConfigured()) {
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
        const rl = await checkRateLimit('patientData', ip);
        if (!rl.success) {
            return NextResponse.json(
                { error: 'Too many requests' },
                { status: 429, headers: getRateLimitHeaders(rl) }
            );
        }
    }

    // 2. Auth
    const ctx = await getAuthContext(req);
    if (!ctx) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!['admin', 'superadmin', 'staff'].includes(ctx.userRole)) {
        await auditCritical({
            userId: ctx.userId,
            userEmail: ctx.userEmail,
            userRole: ctx.userRole,
            action: 'patient_data.create.forbidden',
        });
        return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // 3. Validate
    let body: z.infer<typeof createPatientDataSchema>;
    try {
        body = createPatientDataSchema.parse(await req.json());
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation failed', details: error.errors },
                { status: 400 }
            );
        }
        return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    // 4. Verify patient exists
    const patient = await prisma.patient.findUnique({ where: { id: body.patientId } });
    if (!patient) {
        return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // 5. Encrypt data before storage
    const encrypted = encryptJson(body.data);

    // 6. Store encrypted
    const record = await prisma.patientEncryptedData.create({
        data: {
            patientId: body.patientId,
            dataType: body.dataType,
            encryptedData: encrypted.ciphertext,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            keyVersion: encrypted.keyVersion,
            createdBy: ctx.userId,
        },
    });

    // 7. Audit log (NO PHI in audit)
    await auditLog({
        userId: ctx.userId,
        userEmail: ctx.userEmail,
        userRole: ctx.userRole,
        action: 'patient_data.create',
        resource: 'patient_encrypted_data',
        resourceId: String(record.id),
        data: { patientId: body.patientId, dataType: body.dataType },
        severity: 'info',
    });

    return NextResponse.json({
        success: true,
        id: record.id,
        dataType: record.dataType,
        createdAt: record.createdAt,
    });
}

export async function GET(req: NextRequest) {
    // 1. Rate limit
    if (isRateLimitConfigured()) {
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
        const rl = await checkRateLimit('patientData', ip);
        if (!rl.success) {
            return NextResponse.json(
                { error: 'Too many requests' },
                { status: 429, headers: getRateLimitHeaders(rl) }
            );
        }
    }

    // 2. Auth
    const ctx = await getAuthContext(req);
    if (!ctx) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!['admin', 'superadmin', 'staff'].includes(ctx.userRole)) {
        return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const patientId = req.nextUrl.searchParams.get('patientId');
    if (!patientId) {
        return NextResponse.json({ error: 'patientId required' }, { status: 400 });
    }

    // 3. Fetch encrypted records (RLS: staff can only see their own created records)
    const where: Record<string, unknown> = { patientId: parseInt(patientId, 10) };
    if (ctx.userRole === 'staff') {
        where.createdBy = ctx.userId;
    }

    const records = await prisma.patientEncryptedData.findMany({
        where,
        orderBy: { createdAt: 'desc' },
    });

    // 4. Decrypt each record
    const decrypted = records.map((r) => {
        try {
            const data = decryptJson({
                ciphertext: r.encryptedData ?? r.ciphertext ?? '',
                iv: r.iv,
                authTag: r.authTag,
                keyVersion: r.keyVersion,
            });
            return {
                id: r.id,
                patientId: r.patientId,
                dataType: r.dataType,
                data,
                createdBy: r.createdBy,
                createdAt: r.createdAt,
            };
        } catch {
            return {
                id: r.id,
                patientId: r.patientId,
                dataType: r.dataType,
                data: null,
                decryptionError: true,
                createdBy: r.createdBy,
                createdAt: r.createdAt,
            };
        }
    });

    // 5. Audit
    await auditLog({
        userId: ctx.userId,
        userEmail: ctx.userEmail,
        userRole: ctx.userRole,
        action: 'patient_data.read',
        resource: 'patient_encrypted_data',
        data: { patientId, recordCount: records.length },
    });

    return NextResponse.json({ records: decrypted });
}
