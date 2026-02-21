/**
 * NEXT.JS PREP: Gallery Page
 * Replaces: src/pages/Gallery.tsx
 * 
 * MIGRATION NOTES:
 * - Mixed: Server fetch gallery sections, Client interactive gallery
 * - GalleryModal is 'use client' (keyboard, document.body)
 * - PhotoGridCarousel is 'use client' (drag, touch events)
 * - Use next/image for optimized gallery thumbnails
 */

export default function GalleryPage() {
  return <div><h1>Gallery Page — Skeleton</h1></div>;
}
