/**
 * NEXT.JS PREP: Staff API Route Handler
 * Replaces: server/routes/staff.js + server/controllers/staffController.js (29K)
 * 
 * MIGRATION NOTES:
 * - GET: Public — list staff with translations (applyTranslationsToRows)
 * - POST: Admin-only — create staff member
 * - Replace raw pg queries with Prisma
 * - Replace Express req/res with NextRequest/NextResponse
 * - Port auth middleware check from server/middleware/auth.js
 * - Port file upload for profile photos (R2)
 * - Port translation support (?lang=en|de)
 * 
 * EXPRESS ORIGINAL:
 *   router.get('/', publicRoute, enforceAuth, staffController.getAllStaff);
 *   router.get('/:id', publicRoute, enforceAuth, staffController.getStaffById);
 *   router.post('/', authMiddleware, adminOnly, staffController.createStaff);
 *   router.put('/:id', authMiddleware, adminOnly, staffController.updateStaff);
 *   router.delete('/:id', authMiddleware, adminOnly, staffController.deleteStaff);
 */

import { NextRequest, NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import { requireAuth, requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  // TODO: Port from staffController.getAllStaff
  return NextResponse.json({ message: 'Staff GET — skeleton' });
}

export async function POST(request: NextRequest) {
  // TODO: Port from staffController.createStaff
  // Requires admin auth
  return NextResponse.json({ message: 'Staff POST — skeleton' });
}
