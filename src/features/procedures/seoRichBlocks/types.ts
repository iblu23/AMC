/**
 * SEO Rich Block system for the procedure manager.
 *
 * Modular, SEO-safe content blocks designed for a luxury medical context.
 * Each block is self-contained, rearrangeable, and suitable for both
 * AI generation and manual editing in a structured editor.
 */

// ---------------------------------------------------------------------------
// Typography & Symbol Constants
// ---------------------------------------------------------------------------

/** Luxury section-heading prefix */
export const SYMBOL_SECTION = '✦' as const;
/** Structured subsection indicator */
export const SYMBOL_SUBSECTION = '▸' as const;
/** Trust / assurance check */
export const SYMBOL_TRUST = '✓' as const;
/** Minimalist subheading bullet (filled) */
export const SYMBOL_BULLET_FILLED = '●' as const;
/** Minimalist subheading bullet (open) */
export const SYMBOL_BULLET_OPEN = '○' as const;

/** Strictly limited emoji palette for premium medical use */
export const ALLOWED_EMOJIS = ['🩺', '✨', '🔬', '🛡️'] as const;
export type AllowedEmoji = (typeof ALLOWED_EMOJIS)[number];

// ---------------------------------------------------------------------------
// Block Types
// ---------------------------------------------------------------------------

export type SeoRichBlockType =
    | 'section_heading'
    | 'subsection'
    | 'body_paragraph'
    | 'trust_statement'
    | 'bullet_list'
    | 'keywords_hint'
    | 'spacer';

export interface SeoRichBlockBase {
    /** Unique block ID */
    id: string;
    /** Block discriminant */
    type: SeoRichBlockType;
    /** Ordering index inside the parent content pack */
    orderIndex: number;
    /** Optional emoji accent (max 1 per block) from the approved palette */
    emoji?: AllowedEmoji;
}

/** ✦ Top-level section heading — SEO H2 on public pages */
export interface SectionHeadingBlock extends SeoRichBlockBase {
    type: 'section_heading';
    /** Heading text (auto-prefixed with ✦ on render) */
    heading: string;
    /** Optional short lead-in sentence displayed below the heading */
    leadIn?: string;
}

/** ▸ Structured subsection — SEO H3 inside a section */
export interface SubsectionBlock extends SeoRichBlockBase {
    type: 'subsection';
    /** Subsection title (auto-prefixed with ▸ on render) */
    title: string;
    /** Subsection body content */
    body: string;
}

/** Standard body paragraph — rich copy with SEO keyword density */
export interface BodyParagraphBlock extends SeoRichBlockBase {
    type: 'body_paragraph';
    /** Paragraph text */
    content: string;
}

/** ✓ Trust / assurance statement for credibility signalling */
export interface TrustStatementBlock extends SeoRichBlockBase {
    type: 'trust_statement';
    /** Statement text (auto-prefixed with ✓ on render) */
    statement: string;
}

/** ● / ○ Bullet list for concise data or metrics */
export interface BulletListBlock extends SeoRichBlockBase {
    type: 'bullet_list';
    /** Optional list heading */
    heading?: string;
    /** Items — filled (●) bullets by default */
    items: string[];
    /** Use open (○) style instead of filled */
    openStyle?: boolean;
}

/**
 * Hidden editorial hint block for SEO keyword guidance.
 * Not rendered on public pages — used by AI generators and editors.
 */
export interface KeywordsHintBlock extends SeoRichBlockBase {
    type: 'keywords_hint';
    /** Target keywords / phrases for this content pack */
    keywords: string[];
}

/** Visual spacer for luxury breathing room between sections */
export interface SpacerBlock extends SeoRichBlockBase {
    type: 'spacer';
}

export type SeoRichBlock =
    | SectionHeadingBlock
    | SubsectionBlock
    | BodyParagraphBlock
    | TrustStatementBlock
    | BulletListBlock
    | KeywordsHintBlock
    | SpacerBlock;

// ---------------------------------------------------------------------------
// Content Pack
// ---------------------------------------------------------------------------

/**
 * A content pack groups an ordered list of SEO rich blocks that can be
 * applied to a procedure treatment. Packs are locale-aware and versioned.
 */
export interface SeoRichContentPack {
    /** Pack identifier (matches the procedure treatment locale record) */
    id: string;
    /** Human-readable label for the editor */
    label: string;
    /** Target locale */
    locale: 'pl' | 'en' | 'de';
    /** Monotonic version for editorial audit trail */
    version: number;
    /** Ordered block list */
    blocks: SeoRichBlock[];
}
