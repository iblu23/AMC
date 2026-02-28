/** Block editor type definitions */

export type BlockType =
    | 'paragraph'
    | 'heading'
    | 'image'
    | 'quote'
    | 'list'
    | 'table'
    | 'divider'
    | 'infobox'
    | 'embed'
    | 'code';

export type HeadingLevel = 2 | 3 | 4;

export type ListStyle = 'unordered' | 'ordered';

export type InfoBoxVariant = 'info' | 'warning' | 'tip' | 'important';

export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export interface BlockBase {
    id: string;
    type: BlockType;
    align?: TextAlign;
}

export interface ParagraphBlock extends BlockBase {
    type: 'paragraph';
    content: string;
}

export interface HeadingBlock extends BlockBase {
    type: 'heading';
    content: string;
    level: HeadingLevel;
}

export interface ImageBlock extends BlockBase {
    type: 'image';
    src: string;
    alt: string;
    caption: string;
    width?: number;
}

export interface QuoteBlock extends BlockBase {
    type: 'quote';
    content: string;
    citation: string;
    isExpert?: boolean;
}

export interface ListBlock extends BlockBase {
    type: 'list';
    style: ListStyle;
    items: string[];
}

export interface TableBlock extends BlockBase {
    type: 'table';
    headers: string[];
    rows: string[][];
}

export interface DividerBlock extends BlockBase {
    type: 'divider';
}

export interface InfoBoxBlock extends BlockBase {
    type: 'infobox';
    variant: InfoBoxVariant;
    title: string;
    content: string;
}

export interface EmbedBlock extends BlockBase {
    type: 'embed';
    html: string;
}

export interface CodeBlock extends BlockBase {
    type: 'code';
    content: string;
    language?: string;
}

export type EditorBlock =
    | ParagraphBlock
    | HeadingBlock
    | ImageBlock
    | QuoteBlock
    | ListBlock
    | TableBlock
    | DividerBlock
    | InfoBoxBlock
    | EmbedBlock
    | CodeBlock;

export interface InlineStyle {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
    code?: boolean;
    color?: string;
    backgroundColor?: string;
    fontSize?: string;
    fontFamily?: string;
    link?: string;
    superscript?: boolean;
    subscript?: boolean;
}

export interface EditorState {
    blocks: EditorBlock[];
    activeBlockId: string | null;
    selectedBlockIds: string[];
}

export interface ToolbarMode {
    type: 'inline' | 'block';
    blockType?: BlockType;
}

export interface BlockEditorProps {
    value: string;
    onChange: (html: string) => void;
    focusKeyword?: string;
    placeholder?: string;
}

export const INFO_BOX_ICONS: Record<InfoBoxVariant, string> = {
    info: '💡',
    warning: '⚠️',
    tip: '✅',
    important: '🔴',
};

export const INFO_BOX_LABELS: Record<InfoBoxVariant, string> = {
    info: 'Good to Know',
    warning: 'Warning',
    tip: 'Pro Tip',
    important: 'Important',
};
