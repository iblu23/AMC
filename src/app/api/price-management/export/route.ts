import { NextRequest, NextResponse } from 'next/server';
import { requirePriceManage } from '../auth';
import { priceExportRequestSchema } from '@/domains/price-management/validation';
import { exportPriceData } from '@/server/services/priceManagementService';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requirePriceManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const url = new URL(request.url);
        const rawParams: Record<string, string> = {};
        for (const [key, value] of url.searchParams.entries()) {
            rawParams[key] = value;
        }

        const params = priceExportRequestSchema.parse(rawParams);
        const data = await exportPriceData(params.category, params.status, params.currency);

        if (params.format === 'json') {
            return NextResponse.json({ success: true, data });
        }

        // CSV format
        const headers = [
            'Entry ID',
            'Name',
            'Category',
            'Subcategory',
            'Price (PLN)',
            'Price (EUR)',
            'Price (USD)',
            'Price Text',
            'Status',
            'Duration (min)',
            'Doctor Overrides',
            'Last Changed',
            'Last Changed By',
        ];

        const csvRows = [headers.join(',')];
        for (const row of data) {
            csvRows.push(
                [
                    row.entry_id,
                    `"${row.name.replace(/"/g, '""')}"`,
                    `"${row.category.replace(/"/g, '""')}"`,
                    `"${row.subcategory.replace(/"/g, '""')}"`,
                    row.price_pln,
                    row.price_eur ?? '',
                    row.price_usd ?? '',
                    `"${row.price_text.replace(/"/g, '""')}"`,
                    row.status,
                    row.duration_minutes,
                    row.doctor_overrides,
                    row.last_changed,
                    `"${row.last_changed_by.replace(/"/g, '""')}"`,
                ].join(',')
            );
        }

        return new NextResponse(csvRows.join('\n'), {
            status: 200,
            headers: {
                'Content-Type': 'text/csv; charset=utf-8',
                'Content-Disposition': `attachment; filename="price-export-${new Date().toISOString().split('T')[0]}.csv"`,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Export failed';
        return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/price-management/export' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
