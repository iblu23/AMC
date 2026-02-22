/**
 * Centralized gallery images data (now empty — images come from backend API only)
 * Previously stored hardcoded paths; removed in favor of admin-uploaded content.
 */

export const galleryImages: string[] = [];

/**
 * Get a random subset of gallery images
 * @param count Number of images to return
 * @returns Array of image URLs
 */
export const getRandomGalleryImages = (count: number): string[] => {
    const shuffled = [...galleryImages].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, galleryImages.length));
};

/**
 * Get gallery images by indices
 * @param indices Array of indices to retrieve
 * @returns Array of image URLs
 */
export const getGalleryImagesByIndices = (indices: number[]): string[] => {
    return indices.filter((i) => i >= 0 && i < galleryImages.length).map((i) => galleryImages[i]);
};
