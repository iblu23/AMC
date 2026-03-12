import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

export async function requireExchangeRatesManage(request: NextRequest) {
    return requireAdminRole(request);
}
