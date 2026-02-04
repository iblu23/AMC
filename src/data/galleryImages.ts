/**
 * Centralized gallery images data
 * These images are stored in the public/Gallery folder
 */

export const galleryImages: string[] = [
    '/Gallery/0fb9952b69426281e7a98.jpg',
    '/Gallery/1920b85cf806417bdec25.jpg',
    '/Gallery/1cefb993c068d640bfd95.jpg',
    '/Gallery/206ff2747f59873cfdf66.jpg',
    '/Gallery/2f88139868a6557fb4e19.jpg',
    '/Gallery/49e973b87f94376dd3326.jpg',
    '/Gallery/5fc29fb995c82c6a8bfe2.jpg',
    '/Gallery/68e8f744c2234fe33b914.jpg',
    '/Gallery/6d5dff9765f1543116c39.jpg',
    '/Gallery/81785a16a576aea1883f4.jpg',
    '/Gallery/ce577e5a96d1b4e36b5e2.jpg',
    '/Gallery/ea806a71c525dc8c04e65.jpg',
    '/Gallery/f443aa5400739abe91e85.jpg',
    '/Gallery/fdf8f31f452adfaaa27e3.jpg',
    '/Gallery/fe97df897999faefa0950.jpg',
];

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
