export * from './auth';
export * from './booking';

export * from './agent-platform';
export * from './procedures';
export * from './medical-travel';
export * from './medieval-travel';
// SEO domain: import directly from '@/domains/seo' to avoid naming collisions
// with medical-travel (GeoCoordinates)
// Content domain: import directly from '@/domains/content' to avoid naming collisions
// with news seo types (SeoScore, SeoScoreItem) and other domains
