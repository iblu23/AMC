/**
 * NEXT.JS PREP: Contact Page
 * Replaces: src/pages/Contact.tsx
 * 
 * MIGRATION NOTES:
 * - Server Component wrapper with client ContactForm island
 * - ContactInfo can be Server Component
 * - ContactForm is 'use client' (useState, fetch, hCaptcha)
 * - generateMetadata() for SEO
 */

export default function ContactPage() {
  return <div><h1>Contact Page — Skeleton</h1></div>;
}
