/**
 * Gallery Modal - Public Exports
 *
 * Backwards-compatible exports for gallery modal system.
 * Consumers continue to import from '@/components/GalleryModal' without changes.
 */

// Export desktop implementation as default (maintains backwards compatibility)
export { DesktopGalleryModal as GalleryModal } from './DesktopGalleryModal';

// Export core utilities for advanced use cases
export { useGalleryState } from './core/useGalleryState';
export { usePortalMount } from './core/usePortalMount';
export { useDeviceCapabilities } from './core/useDeviceCapabilities';
export { useMobileGestures } from './core/useMobileGestures';
export { useImagePreload } from './core/useImagePreload';

// Export types
export type {
    GalleryImage,
    GalleryModalBaseProps,
    GalleryNavigationState,
    GalleryNavigationActions,
    UseGalleryStateReturn,
    UseGalleryStateOptions,
    UsePortalMountOptions,
    DeviceContext,
} from './core/types';

// Future: Enable responsive orchestration by uncommenting below
// import { useMediaQuery } from '@/hooks/useMediaQuery';
// export const GalleryModal = (props: GalleryModalBaseProps) => {
//     const isMobile = useMediaQuery('(max-width: 768px)');
//     return isMobile
//         ? <MobileGalleryModal {...props} />
//         : <DesktopGalleryModal {...props} />;
// };
