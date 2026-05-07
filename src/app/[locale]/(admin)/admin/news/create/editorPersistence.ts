import type { NewsSeoMetadata } from '@/domains/news/types';

export type BlockType = 'text' | 'image' | 'video' | 'embed' | 'gallery' | 'poll' | 'cta' | 'raw';

export interface BlockContent {
    text: string;
    url: string;
    alt: string;
    caption: string;
    subtitleTags: boolean;
    images: Array<{
        url: string;
        alt: string;
    }>;
    question: string;
    options: string[];
    label: string;
    provider: string;
    html: string;
}

export interface Block {
    id: string;
    type: BlockType;
    content: BlockContent;
    settings?: Record<string, unknown>;
}

export interface FeaturedImageCandidate {
    imageUrl: string | null;
    imageAlt: string | null;
}

export interface EditorNewsContent {
    title: string;
    slug: string;
    excerpt: string;
    blocks: Block[];
    imageUrl?: string;
    imageAlt?: string;
    authorId?: number;
}

export const createDefaultBlockContent = (): BlockContent => ({
    text: '',
    url: '',
    alt: '',
    caption: '',
    subtitleTags: false,
    images: [],
    question: '',
    options: [],
    label: '',
    provider: '',
    html: '',
});

export const INITIAL_BLOCKS: Block[] = [
    {
        id: '1',
        type: 'text',
        content: {
            ...createDefaultBlockContent(),
            text: 'Witaj w nowym edytorze blokowym Art Medical Center.',
        },
    },
];

export const createBlockId = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    return Math.random().toString(36).slice(2, 11);
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getVideoEmbedUrl(url: string): string | null {
    const ytMatch = url.match(
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]+)/
    );
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;

    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;

    return null;
}

function getEmbedUrl(url: string): string | null {
    const videoEmbed = getVideoEmbedUrl(url);
    if (videoEmbed) return videoEmbed;

    const tiktokMatch = url.match(/tiktok\.com\/@[\w.-]+\/video\/(\d+)/);
    if (tiktokMatch) return `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`;

    return null;
}

const INLINE_TEXT_TAGS = new Set([
    'a',
    'abbr',
    'b',
    'br',
    'cite',
    'code',
    'em',
    'i',
    'mark',
    'small',
    'span',
    'strong',
    'sub',
    'sup',
    'u',
]);

function hasOnlyInlineTextMarkup(el: Element): boolean {
    return Array.from(el.children).every((child) => {
        const tagName = child.tagName.toLowerCase();
        return INLINE_TEXT_TAGS.has(tagName) && hasOnlyInlineTextMarkup(child);
    });
}

function extractInlineText(el: Element): string {
    const clone = el.cloneNode(true) as Element;
    clone.querySelectorAll('br').forEach((br) => {
        br.replaceWith('\n');
    });
    return clone.textContent ?? '';
}

export function htmlToBlocks(html: string, documentRef?: Document): Block[] {
    const doc = documentRef ?? (typeof document !== 'undefined' ? document : undefined);
    if (!html?.trim() || !doc) {
        return INITIAL_BLOCKS;
    }

    const container = doc.createElement('div');
    container.innerHTML = html;
    const blocks: Block[] = [];

    const pushTextBlock = (text: string) => {
        const normalized = text
            .replace(/\r\n?/g, '\n')
            .replace(/[\u00a0\t ]+/g, ' ')
            .replace(/[ \t]*\n[ \t]*/g, '\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        if (!normalized) return;

        blocks.push({
            id: createBlockId(),
            type: 'text',
            content: {
                ...createDefaultBlockContent(),
                text: normalized,
            },
        });
    };

    const pushRawBlock = (markup: string) => {
        const normalized = markup.trim();
        if (!normalized) return;

        blocks.push({
            id: createBlockId(),
            type: 'raw',
            content: {
                ...createDefaultBlockContent(),
                html: normalized,
            },
        });
    };

    Array.from(container.children).forEach((node) => {
        const tagName = node.tagName.toLowerCase();
        const el = node as HTMLElement;
        const dataType = el.dataset?.type;

        if (dataType === 'poll' || el.classList.contains('news-poll')) {
            const question = el.dataset.question || '';
            let options: string[] = [];
            try {
                options = JSON.parse(el.dataset.options || '[]');
            } catch {
                options = Array.from(el.querySelectorAll('.news-poll-option'))
                    .map((opt) => opt.textContent?.trim() || '')
                    .filter(Boolean);
            }

            if (question && options.length > 0) {
                blocks.push({
                    id: createBlockId(),
                    type: 'poll',
                    content: {
                        ...createDefaultBlockContent(),
                        question,
                        options,
                    },
                });
                return;
            }
        }

        if (dataType === 'embed' || dataType === 'video' || el.classList.contains('news-embed')) {
            const url = el.dataset.url || '';
            if (url) {
                blocks.push({
                    id: createBlockId(),
                    type: dataType === 'video' ? 'video' : 'embed',
                    content: {
                        ...createDefaultBlockContent(),
                        url,
                    },
                });
                return;
            }
        }

        if (dataType === 'gallery' || el.classList.contains('news-gallery')) {
            const images = Array.from(el.querySelectorAll('img')).map((img) => ({
                url: img.getAttribute('src') || '',
                alt: img.getAttribute('alt') || '',
            }));
            if (images.length > 0) {
                blocks.push({
                    id: createBlockId(),
                    type: 'gallery',
                    content: {
                        ...createDefaultBlockContent(),
                        images,
                    },
                });
                return;
            }
        }

        if (dataType === 'cta' || el.classList.contains('news-cta')) {
            const link = el.querySelector('a');
            if (link) {
                blocks.push({
                    id: createBlockId(),
                    type: 'cta',
                    content: {
                        ...createDefaultBlockContent(),
                        url: link.getAttribute('href') || '',
                        label: link.textContent?.trim() || '',
                    },
                });
                return;
            }
        }

        if (tagName === 'figure') {
            const image = node.querySelector('img');
            if (image?.getAttribute('src')) {
                blocks.push({
                    id: createBlockId(),
                    type: 'image',
                    content: {
                        ...createDefaultBlockContent(),
                        url: image.getAttribute('src') || '',
                        alt: image.getAttribute('alt') || '',
                        caption: node.querySelector('figcaption')?.textContent?.trim() || '',
                    },
                });
                return;
            }
        }

        if (tagName === 'img' && node.getAttribute('src')) {
            blocks.push({
                id: createBlockId(),
                type: 'image',
                content: {
                    ...createDefaultBlockContent(),
                    url: node.getAttribute('src') || '',
                    alt: node.getAttribute('alt') || '',
                    caption: '',
                },
            });
            return;
        }

        if (tagName === 'p') {
            if (el.children.length > 0 && !hasOnlyInlineTextMarkup(el)) {
                pushRawBlock(el.outerHTML || '');
                return;
            }

            pushTextBlock(extractInlineText(el));
            return;
        }

        if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'].includes(tagName)) {
            pushRawBlock(el.outerHTML || '');
            return;
        }

        if (tagName === 'ul' || tagName === 'ol') {
            pushRawBlock(el.outerHTML || '');
            return;
        }

        if (el.outerHTML?.trim()) {
            pushRawBlock(el.outerHTML);
            return;
        }

        pushTextBlock(node.textContent || '');
    });

    if (blocks.length > 0) {
        return blocks;
    }

    const plainText = container.textContent?.replace(/\s+/g, ' ').trim() || '';
    if (!plainText) {
        return INITIAL_BLOCKS;
    }

    return [
        {
            id: createBlockId(),
            type: 'text',
            content: {
                ...createDefaultBlockContent(),
                text: plainText,
            },
        },
    ];
}

export function blocksToHtml(blocks: Block[]): string {
    return blocks
        .map((block) => {
            switch (block.type) {
                case 'text':
                    return block.content.text
                        ? `<p>${escapeHtml(block.content.text).replace(/\n/g, '<br/>')}</p>`
                        : '';
                case 'image':
                    if (!block.content.url) return '';
                    return `<figure class="article-figure"><img src="${escapeHtml(block.content.url)}" alt="${escapeHtml(block.content.alt || '')}" width="1600" height="900" loading="lazy" decoding="async"/>${block.content.caption ? `<figcaption>${escapeHtml(block.content.caption)}</figcaption>` : ''}</figure>`;
                case 'video': {
                    if (!block.content.url) return '';
                    const embedUrl = getVideoEmbedUrl(block.content.url);
                    if (embedUrl) {
                        return `<div class="news-embed" data-type="video" data-url="${escapeHtml(block.content.url)}"><div class="news-embed-responsive"><iframe src="${escapeHtml(embedUrl)}" frameborder="0" allowfullscreen loading="lazy" width="560" height="315" title="Video"></iframe></div></div>`;
                    }
                    return `<p><a href="${escapeHtml(block.content.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.url)}</a></p>`;
                }
                case 'cta':
                    return block.content.url
                        ? `<div class="news-cta" data-type="cta"><a href="${escapeHtml(block.content.url)}" class="news-cta-button" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.label || block.content.url)}</a></div>`
                        : '';
                case 'embed': {
                    if (!block.content.url) return '';
                    const embedSrc = getEmbedUrl(block.content.url);
                    if (embedSrc) {
                        return `<div class="news-embed" data-type="embed" data-url="${escapeHtml(block.content.url)}"><div class="news-embed-responsive"><iframe src="${escapeHtml(embedSrc)}" frameborder="0" allowfullscreen loading="lazy" width="560" height="315" title="Embedded content"></iframe></div></div>`;
                    }
                    return `<div class="news-embed" data-type="embed" data-url="${escapeHtml(block.content.url)}"><a href="${escapeHtml(block.content.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.url)}</a></div>`;
                }
                case 'poll': {
                    if (!block.content.question || block.content.options.length === 0) {
                        return '';
                    }
                    const optionsJson = JSON.stringify(block.content.options.filter(Boolean));
                    return `<div class="news-poll" data-type="poll" data-question="${escapeHtml(block.content.question)}" data-options="${escapeHtml(optionsJson)}"><h4 class="news-poll-question">${escapeHtml(block.content.question)}</h4><div class="news-poll-options">${block.content.options
                        .filter(Boolean)
                        .map(
                            (opt, index) =>
                                `<div class="news-poll-option" data-index="${index}">${escapeHtml(opt)}</div>`
                        )
                        .join('')}</div></div>`;
                }
                case 'gallery': {
                    if (!block.content.images || block.content.images.length === 0) return '';
                    const imgs = block.content.images
                        .map(
                            (img) =>
                                `<figure class="news-gallery-item"><img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.alt || '')}" loading="lazy" decoding="async" width="1200" height="1200"/></figure>`
                        )
                        .join('');
                    return `<div class="news-gallery" data-type="gallery">${imgs}</div>`;
                }
                case 'raw':
                    return block.content.html.trim();
                default:
                    return '';
            }
        })
        .filter(Boolean)
        .join('\n');
}

export function buildExcerptFallback(blocks: Block[]): string | null {
    const firstText = blocks.find((block) => block.type === 'text' && block.content.text.trim());
    if (!firstText) return null;
    return firstText.content.text.trim().slice(0, 220);
}

export function resolveEffectiveFeaturedImage(
    explicitImageUrl: string | undefined,
    explicitImageAlt: string | undefined,
    fallbackFeaturedImage: FeaturedImageCandidate
): FeaturedImageCandidate {
    return {
        imageUrl: explicitImageUrl?.trim() || fallbackFeaturedImage.imageUrl || null,
        imageAlt: explicitImageAlt?.trim() || fallbackFeaturedImage.imageAlt || null,
    };
}

export function buildNewsSavePayload(input: {
    content: EditorNewsContent;
    seoData: NewsSeoMetadata;
    publish: boolean;
    fallbackFeaturedImage: FeaturedImageCandidate;
}) {
    const featuredImage = resolveEffectiveFeaturedImage(
        input.content.imageUrl,
        input.content.imageAlt,
        input.fallbackFeaturedImage
    );

    return {
        title: input.content.title,
        slug: input.content.slug,
        excerpt: input.content.excerpt || buildExcerptFallback(input.content.blocks),
        content: blocksToHtml(input.content.blocks),
        image_url: featuredImage.imageUrl,
        image_alt: featuredImage.imageAlt,
        author_id: input.content.authorId ?? null,
        is_published: input.publish,
        seo: input.seoData,
    };
}
