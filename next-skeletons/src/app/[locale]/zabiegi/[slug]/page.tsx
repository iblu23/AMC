/**
 * NEXT.JS PREP: Procedure Detail Page
 * Replaces: Part of ProcedureModal.tsx (detail view)
 * 
 * MIGRATION NOTES:
 * - Server Component with ISR (revalidate: 1800)
 * - Fetch procedure by slug from Prisma with steps + images
 * - generateMetadata() with dynamic title/description
 * - BreadcrumbJsonLd + MedicalProcedureJsonLd structured data
 * - Already implemented in amc-next/src/app/[locale]/zabiegi/[slug]/page.tsx
 */

export default function ProcedureDetailPage() {
  return <div><h1>Procedure Detail — Skeleton</h1></div>;
}
