/**
 * Review Automation Config API
 *
 * GET/PUT the single-row review automation configuration.
 * POST to manually trigger a review request for a booking (GDPR-safe).
 *
 * @path /api/admin/review-automation
 * @methods GET, PUT, POST
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq, desc, count } from 'drizzle-orm';
import { createHash, randomBytes } from 'crypto';
import { db } from '@/db/drizzle';
import { reviewAutomationConfig, reviewRequests } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const configUpdateSchema = z.object({
    isEnabled: z.boolean().optional(),
    delayDays: z.number().int().min(0).max(90).optional(),
    gbpReviewLink: z.string().trim().url().max(1000).optional().nullable(),
    emailSubject: z.string().trim().min(1).max(300).optional(),
    emailTemplateHtml: z.string().trim().max(50_000).optional().nullable(),
    emailTemplateText: z.string().trim().max(10_000).optional().nullable(),
    requireGdprMarketing: z.boolean().optional(),
    maxRequestsPerPatient: z.number().int().min(1).max(10).optional(),
});

const manualTriggerSchema = z.object({
    bookingId: z.number().int().positive().optional(),
    patientEmail: z.string().email().max(254),
    gdprConsentConfirmed: z.boolean(),
    channel: z.enum(['email', 'sms']).default('email'),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const [config, recentRequests, stats] = await Promise.all([
            db.select().from(reviewAutomationConfig).where(eq(reviewAutomationConfig.id, 1)),
            db
                .select()
                .from(reviewRequests)
                .orderBy(desc(reviewRequests.createdAt))
                .limit(20),
            db
                .select({ total: count() })
                .from(reviewRequests),
        ]);

        return NextResponse.json({
            success: true,
            data: {
                config: config[0] ?? null,
                recentRequests,
                stats: { total: stats[0]?.total ?? 0 },
            },
        });
    },
    { route: '/api/admin/review-automation' }
);

export const PUT = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const body: unknown = await request.json();
        const parsed = configUpdateSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const d = parsed.data;
        const patch: Partial<typeof reviewAutomationConfig.$inferInsert> = {
            ...(d.isEnabled !== undefined && { isEnabled: d.isEnabled ? 1 : 0 }),
            ...(d.delayDays !== undefined && { delayDays: d.delayDays }),
            ...(d.gbpReviewLink !== undefined && { gbpReviewLink: d.gbpReviewLink }),
            ...(d.emailSubject !== undefined && { emailSubject: d.emailSubject }),
            ...(d.emailTemplateHtml !== undefined && { emailTemplateHtml: d.emailTemplateHtml }),
            ...(d.emailTemplateText !== undefined && { emailTemplateText: d.emailTemplateText }),
            ...(d.requireGdprMarketing !== undefined && {
                requireGdprMarketing: d.requireGdprMarketing ? 1 : 0,
            }),
            ...(d.maxRequestsPerPatient !== undefined && {
                maxRequestsPerPatient: d.maxRequestsPerPatient,
            }),
            updatedAt: new Date(),
            updatedBy: auth.user.id,
        };

        await db
            .insert(reviewAutomationConfig)
            .values({ id: 1, ...patch })
            .onConflictDoUpdate({ target: reviewAutomationConfig.id, set: patch });

        const rows = await db
            .select()
            .from(reviewAutomationConfig)
            .where(eq(reviewAutomationConfig.id, 1));

        logger.info('Review automation config updated', { adminId: auth.user.id });
        return NextResponse.json({ success: true, data: rows[0] ?? null });
    },
    { route: '/api/admin/review-automation' }
);

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const body: unknown = await request.json();
        const parsed = manualTriggerSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { success: false, error: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const d = parsed.data;

        if (!d.gdprConsentConfirmed) {
            return NextResponse.json(
                { success: false, error: 'GDPR consent must be confirmed before sending review request' },
                { status: 422 }
            );
        }

        const patientEmailHash = createHash('sha256').update(d.patientEmail.toLowerCase()).digest('hex');
        const unsubscribeToken = randomBytes(32).toString('hex');

        const inserted = await db
            .insert(reviewRequests)
            .values({
                bookingId: d.bookingId ?? null,
                patientEmailHash,
                channel: d.channel,
                status: 'pending',
                gdprConsentConfirmed: 1,
                unsubscribeToken,
            })
            .returning();

        logger.info('Review request created manually', {
            id: inserted[0]?.id,
            channel: d.channel,
            adminId: auth.user.id,
        });

        return NextResponse.json({ success: true, data: { id: inserted[0]?.id } }, { status: 201 });
    },
    { route: '/api/admin/review-automation' }
);
