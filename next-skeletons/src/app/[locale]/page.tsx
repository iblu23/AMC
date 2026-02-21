/**
 * NEXT.JS PREP: Home Page
 * Replaces: src/pages/Home.tsx
 * 
 * MIGRATION NOTES:
 * - Import Hero, FeaturedProcedures, FeaturedGallery, Services, Testimonials, About
 * - All are 'use client' components (framer-motion, useState, etc.)
 * - SEO via generateMetadata() instead of react-helmet-async <SEO />
 * - StructuredData (MedicalClinic, Physician) rendered as JSON-LD
 * - Page itself can be a Server Component that composes client islands
 */

import type { Metadata } from 'next';
// import { useTranslations } from 'next-intl';
// import { getTranslations } from 'next-intl/server';

// export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
//   const { locale } = await params;
//   const t = await getTranslations({ locale, namespace: 'seo.home' });
//   return {
//     title: t('title'),
//     description: t('description'),
//     alternates: {
//       canonical: `/${locale}`,
//       languages: { pl: '/pl', en: '/en', de: '/de', 'x-default': '/pl' },
//     },
//   };
// }

export default function HomePage() {
  return (
    <div>
      {/* <Hero /> */}
      {/* <FeaturedProcedures /> */}
      {/* <Services /> */}
      {/* <FeaturedGallery /> */}
      {/* <Testimonials /> */}
      {/* <About /> */}
      <h1>Home Page — Skeleton</h1>
    </div>
  );
}
