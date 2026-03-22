import { NextRequest } from 'next/server';
import { db, query, success, error } from '@/db/drizzle';
import jwt from 'jsonwebtoken';
import { log } from '@/lib/logger';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { chatbotConversations } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

function verifyAdmin(header: string | null): boolean {
    if (!header || !header.startsWith('Bearer ')) return false;
    const secret = getJwtSecret({
        context: 'api-chatbot-conversations-verify-admin',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });
    if (!secret) return false;
    try {
        const payload = jwt.verify(header.split(' ')[1], secret) as { role?: string };
        return payload.role === 'admin' || payload.role === 'superadmin';
    } catch {
        return false;
    }
}

async function GETHandler(request: NextRequest) {
    if (!verifyAdmin(request.headers.get('authorization'))) {
        return error('Unauthorized', 401);
    }

    try {
        const page = Math.max(
            1,
            Number.parseInt(request.nextUrl.searchParams.get('page') || '1', 10)
        );
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(request.nextUrl.searchParams.get('limit') || '50', 10))
        );
        const offset = (page - 1) * limit;

        const rows = await db
            .select()
            .from(chatbotConversations)
            .orderBy(desc(chatbotConversations.createdAt))
            .limit(limit)
            .offset(offset);

        return success(rows);
    } catch (e) {
        log.error('Error fetching chatbot conversations', {
            route: '/api/chatbot/conversations',
            error: e,
        });
        return error('Failed to fetch conversations', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/chatbot/conversations' });

async function DELETEHandler(request: NextRequest) {
    if (!verifyAdmin(request.headers.get('authorization'))) {
        return error('Unauthorized', 401);
    }

    try {
        await query('DELETE FROM chatbot_conversations');
        return success({ message: 'Conversations cleared' });
    } catch (e) {
        log.error('Error clearing chatbot conversations', {
            route: '/api/chatbot/conversations',
            error: e,
        });
        return error('Failed to clear conversations', 500);
    }
}

export const DELETE = withErrorHandling(DELETEHandler, { route: '/api/chatbot/conversations' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
