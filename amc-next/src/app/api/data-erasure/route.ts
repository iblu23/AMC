import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { auditLog, auditCritical } from '@/lib/audit';

const createErasureSchema = z.object({
    requesterEmail: z.string().email(),
    requesterName: z.string().min(1).max(200).optional(),
    entityType: z.enum(['patient', 'booking', 'consent']),
    entityId: z.number().int().positive().optional(),
    reason: z.string().max(1000).optional(),
});

const processErasureSchema = z.object({
    status: z.enum(['processing', 'completed', 'denied']),
});

export async function POST(req: NextRequest) {
    try {
        const body = createErasureSchema.parse(await req.json());

        const record = await prisma.dataErasureRequest.create({
            data: {
                requesterEmail: body.requesterEmail,
                requesterName: body.requesterName ?? null,
                entityType: body.entityType,
                entityId: body.entityId != null ? String(body.entityId) : null,
                reason: body.reason ?? null,
            },
        });

        await auditLog({
            action: 'data_erasure.request',
            resource: 'data_erasure_request',
            resourceId: String(record.id),
            data: {
                requesterEmail: body.requesterEmail,
                entityType: body.entityType,
            },
            severity: 'warning',
        });

        return NextResponse.json({
            success: true,
            requestId: record.id,
            message:
                'Your data erasure request has been received. We will process it within 30 days as required by GDPR Art. 17.',
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation failed', details: error.errors },
                { status: 400 }
            );
        }
        console.error('[DATA_ERASURE] Error:', error);
        return NextResponse.json({ error: 'Failed to create erasure request' }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const user = await currentUser();
    const role = (user?.publicMetadata?.role as string) || 'patient';
    if (!['admin', 'superadmin'].includes(role)) {
        return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const status = req.nextUrl.searchParams.get('status') || undefined;
    const page = parseInt(req.nextUrl.searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') || '20', 10), 100);

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const [requests, total] = await Promise.all([
        prisma.dataErasureRequest.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.dataErasureRequest.count({ where }),
    ]);

    return NextResponse.json({
        requests,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    });
}

export async function PUT(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const user = await currentUser();
    const role = (user?.publicMetadata?.role as string) || 'patient';
    if (!['admin', 'superadmin'].includes(role)) {
        return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    try {
        const body = await req.json();
        const { status } = processErasureSchema.parse(body);
        const requestId = parseInt(req.nextUrl.searchParams.get('id') || '0', 10);

        if (!requestId) {
            return NextResponse.json({ error: 'Request ID required' }, { status: 400 });
        }

        const existing = await prisma.dataErasureRequest.findUnique({ where: { id: requestId } });
        if (!existing) {
            return NextResponse.json({ error: 'Request not found' }, { status: 404 });
        }

        if (status === 'completed' && existing.entityType === 'patient' && existing.entityId) {
            const patientId = parseInt(existing.entityId, 10);
            await prisma.$transaction([
                prisma.patientEncryptedData.deleteMany({ where: { patientId } }),
                prisma.patientCommunication.deleteMany({ where: { patientId } }),
                prisma.patientBooking.deleteMany({ where: { patientId } }),
                prisma.patient.update({
                    where: { id: patientId },
                    data: {
                        firstName: '[ERASED]',
                        lastName: '[ERASED]',
                        email: null,
                        phone: null,
                        dateOfBirth: null,
                        pesel: null,
                        address: null,
                        medicalHistory: null,
                        notes: null,
                        isActive: 0,
                    },
                }),
            ]);
        }

        if (status === 'completed' && existing.entityType === 'consent') {
            await prisma.consentRecord.updateMany({
                where: { sessionId: existing.requesterEmail },
                data: { revokedAt: new Date() },
            });
        }

        const updated = await prisma.dataErasureRequest.update({
            where: { id: requestId },
            data: {
                status,
                processedBy: userId,
                processedAt: new Date(),
            },
        });

        await auditCritical({
            userId,
            userEmail: user?.emailAddresses?.[0]?.emailAddress || null,
            userRole: role,
            action: `data_erasure.${status}`,
            resource: 'data_erasure_request',
            resourceId: String(requestId),
            data: {
                entityType: existing.entityType,
                entityId: existing.entityId,
                requesterEmail: existing.requesterEmail,
            },
        });

        return NextResponse.json({ success: true, request: updated });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation failed', details: error.errors },
                { status: 400 }
            );
        }
        console.error('[DATA_ERASURE] Process error:', error);
        return NextResponse.json({ error: 'Failed to process erasure request' }, { status: 500 });
    }
}
