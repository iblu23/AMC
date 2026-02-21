/**
 * NEXT.JS PREP: Procedures API Route Handler
 * Replaces: server/routes/procedures.js + server/controllers/proceduresController.js (26K)
 * 
 * MIGRATION NOTES:
 * - GET: Public — list procedures with categories, steps, translations
 * - POST: Admin-only — create procedure
 * - Complex query with joins: procedures → services, procedure_steps → images
 * - Translation support via applyTranslationsToRows
 * - Category filtering, search, pagination
 * - Slug generation for SEO URLs
 * 
 * EXPRESS ORIGINAL:
 *   router.get('/', publicRoute, enforceAuth, proceduresController.getAllProcedures);
 *   router.get('/:id', publicRoute, enforceAuth, proceduresController.getProcedureById);
 *   router.post('/', authMiddleware, adminOnly, proceduresController.createProcedure);
 *   router.put('/:id', authMiddleware, adminOnly, proceduresController.updateProcedure);
 *   router.delete('/:id', authMiddleware, adminOnly, proceduresController.deleteProcedure);
 */

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  return NextResponse.json({ message: 'Procedures GET — skeleton' });
}

export async function POST(request: NextRequest) {
  return NextResponse.json({ message: 'Procedures POST — skeleton' });
}
