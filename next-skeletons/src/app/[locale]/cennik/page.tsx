/**
 * NEXT.JS PREP: Price List Page
 * Replaces: src/pages/PriceList.tsx
 * 
 * MIGRATION NOTES:
 * - Server Component: fetch services/procedures with prices from Prisma
 * - Pricing component is 'use client' (useEffect, fetch, interactive)
 * - generateMetadata() for SEO
 */

export default function PriceListPage() {
  return <div><h1>Price List Page — Skeleton</h1></div>;
}
