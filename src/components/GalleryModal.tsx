/**
 * Gallery Modal - Backwards-Compatible Export
 * 
 * This file maintains backwards compatibility for existing consumers.
 * It re-exports the desktop implementation from the refactored gallery folder.
 * 
 * Consumers can continue to import:
 * ```ts
 * import { GalleryModal } from '@/components/GalleryModal';
 * ```
 * 
 * Internal implementation now uses extracted core hooks from:
 * - src/components/gallery/core/useGalleryState.ts
 * - src/components/gallery/core/usePortalMount.ts
 */

// Re-export desktop implementation for backwards compatibility
export { GalleryModal } from './gallery';
export type { GalleryModalBaseProps as GalleryModalProps } from './gallery/core/types';

// Legacy implementation removed - now using refactored architecture
// See: src/components/gallery/DesktopGalleryModal.tsx
