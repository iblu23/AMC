/**
 * NEXT.JS PREP: News Page
 * Replaces: src/pages/NewsPage.tsx (13K lines)
 * 
 * MIGRATION NOTES:
 * - Server Component: fetch news from Prisma with pagination
 * - NewsModal is 'use client' (interactive)
 * - generateMetadata() for SEO
 * - ISR with revalidate: 300 (5 min)
 */

export default function NewsPage() {
  return <div><h1>News Page — Skeleton</h1></div>;
}
