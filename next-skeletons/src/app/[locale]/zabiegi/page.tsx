/**
 * NEXT.JS PREP: Procedures Page
 * Replaces: src/pages/Procedures.tsx
 * 
 * MIGRATION NOTES:
 * - Server Component: fetch procedures + categories from Prisma
 * - ProcedureFilters, ProcedureCategoryMenu, ProcedureCard are 'use client'
 * - ProcedureModal is 'use client' (document.body, keyboard)
 * - generateMetadata() for SEO
 */

export default function ProceduresPage() {
  // const procedures = await prisma.procedure.findMany({ include: { service: true } });
  return <div><h1>Procedures Page — Skeleton</h1></div>;
}
