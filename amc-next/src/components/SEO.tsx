'use client';

/**
 * SEO Component - No-op in Next.js
 * Next.js handles metadata via generateMetadata() in page.tsx files.
 * This component exists only for backward compatibility with components that import it.
 */

interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  type?: string;
  noindex?: boolean;
  structuredData?: Record<string, unknown>;
  children?: React.ReactNode;
}

export function SEO(_props: SEOProps) {
  // Next.js handles all meta tags via generateMetadata in page files
  return null;
}
export default SEO;
