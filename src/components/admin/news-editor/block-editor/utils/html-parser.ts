/** Parse HTML string into structured EditorBlock[] array */

import type { EditorBlock, HeadingLevel, InfoBoxVariant } from '../types';
import {
    createParagraph,
    createHeading,
    createImage,
    createQuote,
    createList,
    createTable,
    createDivider,
    createInfoBox,
    createCode,
    createEmbed,
} from './block-factory';

function getTextContent(el: Element): string {
    return el.innerHTML?.trim() ?? el.textContent?.trim() ?? '';
}

function parseInfoBoxVariant(el: Element): InfoBoxVariant {
    const text = el.textContent?.toLowerCase() ?? '';
    if (text.includes('warning') || text.includes('⚠')) return 'warning';
    if (text.includes('tip') || text.includes('✅') || text.includes('pro tip')) return 'tip';
    if (text.includes('important') || text.includes('🔴')) return 'important';
    return 'info';
}

function isInfoBox(el: Element): boolean {
    return el.classList?.contains('info-box') ?? false;
}

function isSectionSummary(el: Element): boolean {
    return el.classList?.contains('section-summary') ?? false;
}

function isExpertQuote(el: Element): boolean {
    return el.classList?.contains('expert-quote') ?? false;
}

function isComparisonTable(el: Element): boolean {
    return (
        el.classList?.contains('comparison-table-wrapper') ||
        el.querySelector('.comparison-table') !== null
    );
}

function parseTableElement(tableEl: Element): { headers: string[]; rows: string[][] } {
    const headers: string[] = [];
    const rows: string[][] = [];

    const thElements = tableEl.querySelectorAll('thead th');
    thElements.forEach((th) => headers.push(th.textContent?.trim() ?? ''));

    const trElements = tableEl.querySelectorAll('tbody tr');
    trElements.forEach((tr) => {
        const row: string[] = [];
        tr.querySelectorAll('td').forEach((td) => row.push(td.textContent?.trim() ?? ''));
        rows.push(row);
    });

    return { headers, rows };
}

export function parseHtmlToBlocks(html: string): EditorBlock[] {
    if (!html.trim()) {
        return [createParagraph()];
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    if (!root) return [createParagraph()];

    const blocks: EditorBlock[] = [];

    for (let i = 0; i < root.childNodes.length; i++) {
        const node = root.childNodes[i];

        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent?.trim();
            if (text) {
                blocks.push(createParagraph(text));
            }
            continue;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) continue;

        const el = node as Element;
        const tagName = el.tagName.toLowerCase();

        // Info box
        if (tagName === 'div' && isInfoBox(el)) {
            const variant = parseInfoBoxVariant(el);
            const contentEl = el.querySelector('.info-box-content');
            const titleEl = contentEl?.querySelector('strong');
            const contentParagraphs = contentEl?.querySelectorAll('p');
            const title = titleEl?.textContent?.trim().replace(/:$/, '') ?? '';
            const content = contentParagraphs
                ? Array.from(contentParagraphs)
                      .map((p) => p.innerHTML?.trim())
                      .join('\n')
                : (contentEl?.innerHTML?.trim() ?? '');
            blocks.push(createInfoBox(variant, title, content));
            continue;
        }

        // Section summary (treat as info box tip)
        if (tagName === 'div' && isSectionSummary(el)) {
            const content = el.innerHTML?.trim() ?? '';
            blocks.push(createInfoBox('tip', 'In summary', content));
            continue;
        }

        // Comparison table wrapper
        if (tagName === 'div' && isComparisonTable(el)) {
            const tableEl = el.querySelector('table') ?? el;
            const { headers, rows } = parseTableElement(tableEl);
            blocks.push(createTable(headers, rows));
            continue;
        }

        // Headings
        if (/^h[2-4]$/.test(tagName)) {
            const level = parseInt(tagName[1], 10) as HeadingLevel;
            blocks.push(createHeading(level, getTextContent(el)));
            continue;
        }

        // Paragraph
        if (tagName === 'p') {
            // Engaging question
            if (el.classList?.contains('article-question')) {
                blocks.push(createParagraph(getTextContent(el)));
            } else {
                blocks.push(createParagraph(getTextContent(el)));
            }
            continue;
        }

        // Expert quote blockquote
        if (tagName === 'blockquote' && isExpertQuote(el)) {
            const pEl = el.querySelector('p');
            const citeEl = el.querySelector('cite');
            const content = pEl?.textContent?.trim().replace(/^"|"$/g, '') ?? '';
            const citation = citeEl?.textContent?.trim().replace(/^—\s*/, '') ?? '';
            blocks.push(createQuote(content, citation, true));
            continue;
        }

        // Regular blockquote
        if (tagName === 'blockquote') {
            const pEl = el.querySelector('p');
            const content = pEl ? pEl.innerHTML?.trim() : el.innerHTML?.trim();
            blocks.push(createQuote(content, '', false));
            continue;
        }

        // Lists
        if (tagName === 'ul' || tagName === 'ol') {
            const style = tagName === 'ol' ? 'ordered' : 'unordered';
            const items: string[] = [];
            el.querySelectorAll('li').forEach((li) => {
                items.push(li.innerHTML?.trim() ?? '');
            });
            blocks.push(createList(style as 'ordered' | 'unordered', items.length ? items : ['']));
            continue;
        }

        // Table (standalone)
        if (tagName === 'table') {
            const { headers, rows } = parseTableElement(el);
            blocks.push(createTable(headers, rows));
            continue;
        }

        // Figure (image with caption)
        if (tagName === 'figure') {
            const imgEl = el.querySelector('img');
            const captionEl = el.querySelector('figcaption');
            blocks.push(
                createImage(
                    imgEl?.getAttribute('src') ?? '',
                    imgEl?.getAttribute('alt') ?? '',
                    captionEl?.textContent?.trim() ?? ''
                )
            );
            continue;
        }

        // Standalone image
        if (tagName === 'img') {
            blocks.push(
                createImage(el.getAttribute('src') ?? '', el.getAttribute('alt') ?? '', '')
            );
            continue;
        }

        // Divider
        if (tagName === 'hr') {
            blocks.push(createDivider());
            continue;
        }

        // Pre/code blocks
        if (tagName === 'pre') {
            const codeEl = el.querySelector('code');
            const lang = codeEl?.className?.replace('language-', '') ?? '';
            blocks.push(createCode(codeEl?.textContent ?? el.textContent ?? '', lang));
            continue;
        }

        // Generic div - try to parse as embed
        if (tagName === 'div') {
            const innerHtml = el.innerHTML?.trim();
            if (innerHtml) {
                blocks.push(createEmbed(innerHtml));
            }
            continue;
        }

        // Fallback: treat unknown elements as paragraph with their HTML
        blocks.push(createParagraph(el.outerHTML));
    }

    if (blocks.length === 0) {
        blocks.push(createParagraph());
    }

    return blocks;
}
