interface BlockImageContent {
    url?: string;
    alt?: string;
}

interface BlockForImageFallback {
    type?: string;
    content?: BlockImageContent;
}

export function resolveFeaturedImageFromBlocks(blocks: BlockForImageFallback[]): {
    imageUrl: string | null;
    imageAlt: string | null;
} {
    const firstImage = blocks.find(
        (block) => block.type === 'image' && (block.content?.url?.trim() ?? '')
    );

    if (!firstImage) {
        return { imageUrl: null, imageAlt: null };
    }

    const imageUrl = firstImage.content?.url?.trim() ?? '';
    const imageAlt = firstImage.content?.alt?.trim() ?? '';

    return {
        imageUrl: imageUrl || null,
        imageAlt: imageAlt || null,
    };
}
