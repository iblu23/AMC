import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { ZodError } from 'zod';
import { PERMISSIONS, requirePermission } from '../auth';
import { bookingBulkDeleteSchema } from '@/server/validators/booking';
import { verifyAdminPassword, hashAdminPassword } from '@/server/security/passwordHasher';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
import {
    rateLimitErrorResponse,
    validationErrorResponse,
    zodIssues,
} from '@/server/utils/validationResponses';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requirePermission(request, PERMISSIONS.BOOKINGS_EDIT);
        if (!auth.allowed) return auth.response;
        const adminId = auth.user?.id;

        try {
            const clientIp = getClientIp(request);
            const rateLimit = checkRateLimit({
                key: `bookings:bulk-delete:${clientIp}`,
                limit: 12,
                windowMs: 60_000,
            });

            if (!rateLimit.allowed) {
                return rateLimitErrorResponse({
                    route: '/api/bookings/bulk-delete',
                    retryAfterSeconds: rateLimit.retryAfterSeconds,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            const body = bookingBulkDeleteSchema.parse(await request.json());
            const { ids, password } = body;

            if (!adminId) {
                return NextResponse.json(
                    { success: false, error: 'Admin authentication required' },
                    { status: 401 }
                );
            }

            const { rows: adminRows } = await query<{ password_hash: string }>(
                'SELECT password_hash FROM admin_users WHERE id = $1',
                [adminId]
            );
            if (!adminRows[0]) {
                return NextResponse.json(
                    { success: false, error: 'Admin user not found' },
                    { status: 404 }
                );
            }

            const { valid: isValid, requiresRehash } = await verifyAdminPassword(
                password,
                adminRows[0].password_hash
            );
            if (!isValid) {
                return NextResponse.json(
                    { success: false, error: 'Invalid admin password' },
                    { status: 403 }
                );
            }

            if (requiresRehash) {
                const newHash = await hashAdminPassword(password);
                await query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [
                    newHash,
                    adminId,
                ]);
            }

            const { rowCount } = await query('DELETE FROM bookings WHERE id = ANY($1::int[])', [
                ids,
            ]);

            return NextResponse.json({
                success: true,
                message: `Successfully deleted ${rowCount ?? 0} booking records`,
            });
        } catch (error) {
            if (error instanceof ZodError) {
                return validationErrorResponse({
                    route: '/api/bookings/bulk-delete',
                    message: 'Invalid bulk delete payload',
                    issues: zodIssues(error),
                    status: 400,
                    requestId: request.headers.get('x-request-id') ?? undefined,
                });
            }

            throw error;
        }
    },
    {
        route: '/api/bookings/bulk-delete',
    }
);

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
