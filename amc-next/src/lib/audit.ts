import { prisma } from './prisma';
import { headers } from 'next/headers';
import type { Prisma } from '@prisma/client';

export type AuditSeverity = 'info' | 'warning' | 'critical';

export interface AuditEntry {
    userId?: string | null;
    userEmail?: string | null;
    userRole?: string | null;
    action: string;
    resource?: string;
    resourceId?: string;
    data?: Record<string, unknown>;
    severity?: AuditSeverity;
}

function stripPHI(data: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
    if (!data) return undefined;
    const PHI_FIELDS = [
        'pesel',
        'ssn',
        'medicalHistory',
        'medical_history',
        'dateOfBirth',
        'date_of_birth',
        'address',
        'phone',
        'encryptedData',
        'encrypted_data',
        'password',
        'passwordHash',
    ];
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
        if (PHI_FIELDS.includes(key)) {
            sanitized[key] = '[REDACTED]';
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            sanitized[key] = stripPHI(value as Record<string, unknown>);
        } else {
            sanitized[key] = value;
        }
    }
    return sanitized;
}

async function getRequestMeta(): Promise<{
    ip: string | null;
    userAgent: string | null;
    geo: string | null;
}> {
    try {
        const h = await headers();
        return {
            ip: h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null,
            userAgent: h.get('user-agent') || null,
            geo: h.get('x-vercel-ip-country') || null,
        };
    } catch {
        return { ip: null, userAgent: null, geo: null };
    }
}

export async function auditLog(entry: AuditEntry): Promise<void> {
    try {
        const meta = await getRequestMeta();
        await prisma.auditLog.create({
            data: {
                userId: entry.userId ?? null,
                userEmail: entry.userEmail ?? null,
                userRole: entry.userRole ?? null,
                action: entry.action,
                resource: entry.resource ?? null,
                resourceId: entry.resourceId ?? null,
                ip: meta.ip,
                userAgent: meta.userAgent,
                geo: meta.geo,
                data: (stripPHI(entry.data) as Prisma.InputJsonValue) ?? undefined,
                severity: entry.severity ?? 'info',
            },
        });
    } catch (error) {
        console.error('[AUDIT] Failed to write audit log:', error);
    }
}

export async function auditCritical(entry: Omit<AuditEntry, 'severity'>): Promise<void> {
    return auditLog({ ...entry, severity: 'critical' });
}

export async function auditWarning(entry: Omit<AuditEntry, 'severity'>): Promise<void> {
    return auditLog({ ...entry, severity: 'warning' });
}

export async function getAuditLogs(params: {
    userId?: string;
    action?: string;
    resource?: string;
    severity?: AuditSeverity;
    from?: Date;
    to?: Date;
    page?: number;
    limit?: number;
}) {
    const { userId, action, resource, severity, from, to, page = 1, limit = 50 } = params;
    const where: Record<string, unknown> = {};

    if (userId) where.userId = userId;
    if (action) where.action = { contains: action };
    if (resource) where.resource = resource;
    if (severity) where.severity = severity;
    if (from || to) {
        where.timestamp = {};
        if (from) (where.timestamp as Record<string, unknown>).gte = from;
        if (to) (where.timestamp as Record<string, unknown>).lte = to;
    }

    const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
            where,
            orderBy: { timestamp: 'desc' },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.auditLog.count({ where }),
    ]);

    return { logs, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function purgeExpiredAuditLogs(): Promise<number> {
    const retentionDays = parseInt(process.env.AUDIT_RETENTION_DAYS || '730', 10);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - retentionDays);

    const result = await prisma.auditLog.deleteMany({
        where: { timestamp: { lt: cutoff } },
    });
    return result.count;
}
