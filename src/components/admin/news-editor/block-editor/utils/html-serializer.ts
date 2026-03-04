/** Serialize EditorBlock[] back to clean HTML string */

import { INFO_BOX_ICONS, INFO_BOX_LABELS, type EditorBlock } from '../types';

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function alignAttr(align?: string): string {
    if (!align || align === 'left') return '';
    return ` style="text-align: ${align}"`;
}

function serializeBlock(block: EditorBlock): string {
    switch (block.type) {
        case 'paragraph': {
            if (!block.content.trim()) return '';
            return `<p${alignAttr(block.align)}>${block.content}</p>`;
        }
        case 'heading': {
            const tag = `h${block.level}`;
            return `<${tag}${alignAttr(block.align)}>${block.content}</${tag}>`;
        }
        case 'image': {
            const altAttr = block.alt ? ` alt="${escapeHtml(block.alt)}"` : ' alt=""';
            const srcAttr = block.src ? ` src="${escapeHtml(block.src)}"` : '';
            const width =
                Number.isFinite(block.width) && Number(block.width) > 0
                    ? Number(block.width)
                    : 1600;
            const height = Math.round((width * 9) / 16);
            const sizingAttrs = ` width="${width}" height="${height}" loading="lazy" decoding="async"`;
            if (block.caption) {
                return `<figure class="article-figure">\n  <img${srcAttr}${altAttr}${sizingAttrs} />\n  <figcaption>${block.caption}</figcaption>\n</figure>`;
            }
            return `<img${srcAttr}${altAttr}${sizingAttrs} />`;
        }
        case 'quote': {
            if (block.isExpert) {
                const cite = block.citation ? `\n  <cite>— ${block.citation}</cite>` : '';
                return `<blockquote class="expert-quote">\n  <p>"${block.content}"</p>${cite}\n</blockquote>`;
            }
            return `<blockquote>\n  <p>${block.content}</p>\n</blockquote>`;
        }
        case 'list': {
            const tag = block.style === 'ordered' ? 'ol' : 'ul';
            const items = block.items.map((item) => `  <li>${item}</li>`).join('\n');
            return `<${tag}>\n${items}\n</${tag}>`;
        }
        case 'table': {
            const headerCells = block.headers
                .map((h) => `      <th>${escapeHtml(h)}</th>`)
                .join('\n');
            const bodyRows = block.rows
                .map((row) => {
                    const cells = row.map((c) => `      <td>${escapeHtml(c)}</td>`).join('\n');
                    return `    <tr>\n${cells}\n    </tr>`;
                })
                .join('\n');
            return `<div class="comparison-table-wrapper">\n<table class="comparison-table">\n  <thead>\n    <tr>\n${headerCells}\n    </tr>\n  </thead>\n  <tbody>\n${bodyRows}\n  </tbody>\n</table>\n</div>`;
        }
        case 'divider':
            return '<hr class="section-break" />';
        case 'infobox': {
            const icon = INFO_BOX_ICONS[block.variant];
            const label = block.title || INFO_BOX_LABELS[block.variant];
            return `<div class="info-box">\n  <div class="info-box-icon">${icon}</div>\n  <div class="info-box-content">\n    <strong>${label}:</strong>\n    <p>${block.content}</p>\n  </div>\n</div>`;
        }
        case 'embed':
            return block.html;
        case 'code': {
            const langClass = block.language
                ? ` class="language-${escapeHtml(block.language)}"`
                : '';
            return `<pre><code${langClass}>${escapeHtml(block.content)}</code></pre>`;
        }
        default:
            return '';
    }
}

export function serializeBlocksToHtml(blocks: EditorBlock[]): string {
    return blocks.map(serializeBlock).filter(Boolean).join('\n\n');
}
