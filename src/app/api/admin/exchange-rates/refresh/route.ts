import { NextRequest, NextResponse } from 'next/server';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireRole, ROLES } from '@/app/api/_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';
import { getCurrentExchangeRates } from '@/server/services/exchangeRatesService';
import { invalidateFxContent } from '@/lib/cache/invalidation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    // Exchange-rate refresh is a superadmin-only operation (system:exchange_rates_manage)
    const auth = await requireRole(request, ROLES.SUPER_ADMIN, {
        failureMessage: 'Superadmin access required',
        auditContext: {
            resource: 'exchange-rates',
            action: 'refresh',
        },
    });
    if (!auth.allowed) return auth.response;

    const snapshot = await getCurrentExchangeRates({
        forceExternalRefresh: true,
        allowExternalRefresh: false,
    });

    log.info('Admin exchange rate refresh completed', {
        route: '/api/admin/exchange-rates/refresh',
        actorId: auth.user.id,
        source: snapshot.source,
        stale: snapshot.stale,
        rateCount: Object.keys(snapshot.rates).length,
    });

    // Propagate new revision to SSE clients and bust price-list caches.
    invalidateFxContent(snapshot.revision);

    return NextResponse.json({
        success: true,
        data: {
            source: snapshot.source,
            stale: snapshot.stale,
            fetchedAt: snapshot.fetchedAt,
            rateCount: Object.keys(snapshot.rates).length,
        },
        warning: snapshot.stale
            ? 'Exchange-rate refresh completed but the snapshot remains stale. Check server logs.'
            : undefined,
    });
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/admin/exchange-rates/refresh',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
