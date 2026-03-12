import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

export async function requireExchangeRatesManage(request: NextRequest) {
    return requireAdminRole(request);
}
