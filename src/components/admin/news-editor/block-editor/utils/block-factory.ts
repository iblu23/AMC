/** Utilities for generating unique block IDs and creating default blocks */

import type {
    EditorBlock,
    ParagraphBlock,
    HeadingBlock,
    ImageBlock,
    QuoteBlock,
    ListBlock,
    TableBlock,
    DividerBlock,
    InfoBoxBlock,
    EmbedBlock,
    CodeBlock,
    HeadingLevel,
    ListStyle,
    InfoBoxVariant,
} from '../types';

let idCounter = 0;

export function generateBlockId(): string {
    idCounter += 1;
    return `block-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function createParagraph(content = ''): ParagraphBlock {
    return { id: generateBlockId(), type: 'paragraph', content };
}

export function createHeading(level: HeadingLevel = 2, content = ''): HeadingBlock {
    return { id: generateBlockId(), type: 'heading', level, content };
}

export function createImage(src = '', alt = '', caption = ''): ImageBlock {
    return { id: generateBlockId(), type: 'image', src, alt, caption };
}

export function createQuote(content = '', citation = '', isExpert = false): QuoteBlock {
    return { id: generateBlockId(), type: 'quote', content, citation, isExpert };
}

export function createList(style: ListStyle = 'unordered', items: string[] = ['']): ListBlock {
    return { id: generateBlockId(), type: 'list', style, items };
}

export function createTable(
    headers: string[] = ['Column 1', 'Column 2', 'Column 3'],
    rows: string[][] = [['', '', '']]
): TableBlock {
    return { id: generateBlockId(), type: 'table', headers, rows };
}

export function createDivider(): DividerBlock {
    return { id: generateBlockId(), type: 'divider' };
}

export function createInfoBox(
    variant: InfoBoxVariant = 'info',
    title = '',
    content = ''
): InfoBoxBlock {
    return { id: generateBlockId(), type: 'infobox', variant, title, content };
}

export function createEmbed(html = ''): EmbedBlock {
    return { id: generateBlockId(), type: 'embed', html };
}

export function createCode(content = '', language = ''): CodeBlock {
    return { id: generateBlockId(), type: 'code', content, language };
}

export function duplicateBlock(block: EditorBlock): EditorBlock {
    return { ...structuredClone(block), id: generateBlockId() };
}
