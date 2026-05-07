import PageIntroBackground from '@/components/PageIntroBackground';
import { GallerySkeleton } from '@/components/SkeletonLoader';

/**
 * Gallery route skeleton.
 *
 * The live page lazy-loads `Gallery3D` (Three.js + R3F) via `next/dynamic`,
 * which can take several hundred ms to hydrate even with chunks cached.
 * This skeleton fills the viewport instantly so the click feels resolved.
 */
export default function GalleryLoading() {
    return (
        <div
            className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="galeria"
        >
            <PageIntroBackground />
            <GallerySkeleton />
        </div>
    );
}
