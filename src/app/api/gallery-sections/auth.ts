import { NextRequest } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';

export async function requireImagesManage(request: NextRequest) {
    return requireAdminRole(request);
}
