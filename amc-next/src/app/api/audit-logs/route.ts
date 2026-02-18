import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { getAuditLogs } from '@/lib/audit';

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

    const params = req.nextUrl.searchParams;
    const result = await getAuditLogs({
        userId: params.get('userId') || undefined,
        action: params.get('action') || undefined,
        resource: params.get('resource') || undefined,
        severity: (params.get('severity') as 'info' | 'warning' | 'critical') || undefined,
        from: params.get('from') ? new Date(params.get('from')!) : undefined,
        to: params.get('to') ? new Date(params.get('to')!) : undefined,
        page: params.get('page') ? parseInt(params.get('page')!, 10) : 1,
        limit: Math.min(parseInt(params.get('limit') || '50', 10), 100),
    });

    return NextResponse.json(result);
}
