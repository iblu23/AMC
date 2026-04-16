/**
 * Public-facing renderer for SEO Rich Content Blocks.
 *
 * Produces semantic HTML (h2/h3/p/ul) with proper heading hierarchy
 * for search-engine indexing and screen-reader accessibility.
 */

import {
    SYMBOL_SECTION,
    SYMBOL_SUBSECTION,
    SYMBOL_TRUST,
    SYMBOL_BULLET_FILLED,
    SYMBOL_BULLET_OPEN,
    type SeoRichBlock,
    type SeoRichContentPack,
} from '@/features/procedures/seoRichBlocks/types';

interface ProcedureSeoRichBlocksProps {
    pack: SeoRichContentPack | null | undefined;
}

function renderBlock(block: SeoRichBlock) {
    switch (block.type) {
        case 'section_heading':
            return (
                <div key={block.id} className="mt-12 mb-4">
                    <h2 className="text-2xl font-semibold tracking-tight text-[#1A2332]">
                        <span className="mr-2 text-[#6B3A6B]" aria-hidden="true">
                            {SYMBOL_SECTION}
                        </span>
                        {block.heading}
                        {block.emoji && (
                            <span className="ml-2" aria-hidden="true">
                                {block.emoji}
                            </span>
                        )}
                    </h2>
                    {block.leadIn && (
                        <p className="mt-2 text-base leading-relaxed text-[#5A6A7E]">
                            {block.leadIn}
                        </p>
                    )}
                </div>
            );

        case 'subsection':
            return (
                <div key={block.id} className="mt-8 mb-3 pl-4">
                    <h3 className="text-lg font-medium tracking-tight text-[#2D202C]">
                        <span className="mr-2 text-[#CEA277]" aria-hidden="true">
                            {SYMBOL_SUBSECTION}
                        </span>
                        {block.title}
                        {block.emoji && (
                            <span className="ml-2" aria-hidden="true">
                                {block.emoji}
                            </span>
                        )}
                    </h3>
                    {block.body && (
                        <p className="mt-2 text-sm leading-relaxed text-[#2D202C]">{block.body}</p>
                    )}
                </div>
            );

        case 'body_paragraph':
            return (
                <p key={block.id} className="my-4 text-base leading-relaxed text-[#2D202C]">
                    {block.emoji && (
                        <span className="mr-1" aria-hidden="true">
                            {block.emoji}
                        </span>
                    )}
                    {block.content}
                </p>
            );

        case 'trust_statement':
            return (
                <p
                    key={block.id}
                    className="my-3 rounded-lg border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-900"
                >
                    <span className="mr-2 font-bold" aria-hidden="true">
                        {SYMBOL_TRUST}
                    </span>
                    {block.statement}
                </p>
            );

        case 'bullet_list': {
            const symbol = block.openStyle ? SYMBOL_BULLET_OPEN : SYMBOL_BULLET_FILLED;
            return (
                <div key={block.id} className="my-4">
                    {block.heading && (
                        <p className="mb-2 text-sm font-medium text-[#5A6A7E]">{block.heading}</p>
                    )}
                    <ul className="space-y-1.5 pl-4" role="list">
                        {block.items
                            .filter((item) => item.trim())
                            .map((item, idx) => (
                                <li
                                    key={idx}
                                    className="flex items-start gap-2 text-sm text-[#2D202C]"
                                >
                                    <span
                                        className="mt-0.5 text-xs text-[#8FA0B4]"
                                        aria-hidden="true"
                                    >
                                        {symbol}
                                    </span>
                                    <span>{item}</span>
                                </li>
                            ))}
                    </ul>
                </div>
            );
        }

        case 'spacer':
            return <div key={block.id} className="h-6" aria-hidden="true" />;

        case 'keywords_hint':
            // Not rendered on public pages
            return null;

        default:
            return null;
    }
}

export default function ProcedureSeoRichBlocks({ pack }: ProcedureSeoRichBlocksProps) {
    if (!pack || !pack.blocks || pack.blocks.length === 0) {
        return null;
    }

    const sorted = [...pack.blocks].sort((a, b) => a.orderIndex - b.orderIndex);

    return (
        <section className="mx-auto max-w-3xl" aria-label="Procedure details">
            {sorted.map(renderBlock)}
        </section>
    );
}
