import { NextRequest } from 'next/server';
import { loginHandler } from '@/domains/auth/api/handlers';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    return loginHandler(request);
}
