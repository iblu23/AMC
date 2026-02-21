/**
 * NEXT.JS PREP: Staff Page
 * Replaces: src/pages/Staff.tsx
 * 
 * MIGRATION NOTES:
 * - Server Component: fetch staff from Prisma directly
 * - StaffCarousel and StaffModal are 'use client' (interactive)
 * - generateMetadata() for SEO
 * - Structured data: Physician JSON-LD
 */

export default function StaffPage() {
  // const staff = await prisma.staff.findMany({ where: { is_active: true }, orderBy: { order_index: 'asc' } });
  return <div><h1>Staff Page — Skeleton</h1></div>;
}
