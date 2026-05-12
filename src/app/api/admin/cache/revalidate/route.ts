import { NextRequest, NextResponse } from 'next/server';
import { revalidateDoctorAvailability } from '@/app/[locale]/(marketing)/konsultacja/_lib/doctorAvailabilityCache';
import { revalidateTag } from 'next/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';

/**
 * POST /api/admin/cache/revalidate
 * 
 * Revalidates cached data after admin updates.
 * Following AMC 21-System Mesh: System 10 (Performance) + System 19 (Deployment)
 * 
 * Supported tags:
 * - 'available-doctors': Doctor availability on consultation page
 * - 'staff': General staff data
 * - 'procedures': Procedure listings
 * - 'price-list': Pricing data
 * 
 * Body: { tags: string[], paths?: string[] }
 */
async function POSTHandler(request: NextRequest) {
    // TODO: Add admin auth check here
    // const session = await getServerSession(authOptions);
    // if (!session?.user?.role === 'admin') {
    //     return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    // }

    try {
        const body = await request.json();
        const { tags = [], paths = [] } = body;

        const results: {
            tags: { tag: string; success: boolean }[];
            paths: { path: string; success: boolean }[];
        } = {
            tags: [],
            paths: [],
        };

        // Revalidate specific tags
        for (const tag of tags) {
            try {
                if (tag === 'available-doctors') {
                    await revalidateDoctorAvailability();
                } else {
                    revalidateTag(tag, { expire: 0 });
                }
                results.tags.push({ tag, success: true });
            } catch (error) {
                console.error(`[CacheRevalidate] Failed to revalidate tag: ${tag}`, error);
                results.tags.push({ tag, success: false });
            }
        }

        // Return detailed results for monitoring
        const allSucceeded = results.tags.every((r) => r.success);
        
        return NextResponse.json({
            success: allSucceeded,
            data: results,
            message: allSucceeded 
                ? 'Cache revalidated successfully' 
                : 'Some cache revalidations failed',
        }, {
            status: allSucceeded ? 200 : 207, // 207 Multi-Status for partial success
        });
    } catch (error) {
        console.error('[CacheRevalidate] Error processing request:', error);
        return NextResponse.json({
            success: false,
            error: 'Invalid request body',
        }, { status: 400 });
    }
}

/**
 * GET /api/admin/cache/revalidate
 * 
 * Health check endpoint for cache revalidation status
 */
async function GETHandler() {
    return NextResponse.json({
        success: true,
        data: {
            supportedTags: [
                'available-doctors',
                'staff',
                'procedures',
                'price-list',
                'consultation-data',
            ],
            documentation: 'POST with { tags: string[] } to revalidate',
        },
    });
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/admin/cache/revalidate' });
export const GET = withErrorHandling(GETHandler, { route: '/api/admin/cache/revalidate' });
