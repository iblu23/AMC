import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { reviewRequests } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

const html = (title: string, body: string, status: number) =>
    new NextResponse(
        `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
  body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8f5f2}
  .card{max-width:480px;width:90%;background:#fff;border-radius:16px;padding:40px 32px;text-align:center;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  h1{font-size:1.25rem;color:#2D202C;margin:0 0 12px}
  p{font-size:.9rem;color:#5A6A7E;line-height:1.6;margin:0}
  .icon{font-size:2.5rem;margin-bottom:16px}
</style>
</head>
<body><div class="card"><div class="icon">${status === 200 ? '✅' : '❌'}</div><h1>${title}</h1><p>${body}</p></div></body>
</html>`,
        { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );

export async function GET(request: NextRequest) {
    const token = request.nextUrl.searchParams.get('token');

    if (!token || token.length < 32) {
        return html('Invalid Link', 'This unsubscribe link is invalid or has expired.', 400);
    }

    const rows = await db
        .select({ id: reviewRequests.id, status: reviewRequests.status })
        .from(reviewRequests)
        .where(eq(reviewRequests.unsubscribeToken, token))
        .limit(1);

    if (rows.length === 0) {
        return html(
            'Link Not Found',
            'This unsubscribe link is invalid or has already been used.',
            404
        );
    }

    const row = rows[0];

    if (row.status === 'opted_out') {
        return html(
            'Already Unsubscribed',
            'You have already been removed from our review request emails. No further action is needed.',
            200
        );
    }

    await db
        .update(reviewRequests)
        .set({ status: 'opted_out', unsubscribeToken: null })
        .where(eq(reviewRequests.id, row.id));

    return html(
        'Successfully Unsubscribed',
        'You have been removed from our review request emails and will not receive any further requests from us.',
        200
    );
}
