'use client';

import React, { useRef, useCallback, useState } from 'react';
import {
    Bold,
    Italic,
    Underline,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Link as LinkIcon,
    Quote,
    Code,
    Lightbulb,
    MessageSquareQuote,
    Table2,
    FileText,
    HelpCircle,
    ImagePlus,
    Minus,
    ChevronDown,
    Pilcrow,
} from 'lucide-react';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    focusKeyword?: string;
    placeholder?: string;
}

interface ToolbarAction {
    icon: React.ReactNode;
    label: string;
    tag: string;
    block?: boolean;
}

interface ContentBlock {
    icon: React.ReactNode;
    label: string;
    description: string;
    template: string;
}

const INLINE_ACTIONS: ToolbarAction[] = [
    { icon: <Bold size={16} />, label: 'Bold', tag: 'strong' },
    { icon: <Italic size={16} />, label: 'Italic', tag: 'em' },
    { icon: <Underline size={16} />, label: 'Underline', tag: 'u' },
    { icon: <Code size={16} />, label: 'Code', tag: 'code' },
    { icon: <LinkIcon size={16} />, label: 'Link', tag: 'a' },
];

const HEADING_ACTIONS: ToolbarAction[] = [
    { icon: <Heading2 size={16} />, label: 'Heading 2', tag: 'h2', block: true },
    { icon: <Heading3 size={16} />, label: 'Heading 3', tag: 'h3', block: true },
];

const BLOCK_ACTIONS: ToolbarAction[] = [
    { icon: <List size={16} />, label: 'Bullet List', tag: 'ul', block: true },
    { icon: <ListOrdered size={16} />, label: 'Numbered List', tag: 'ol', block: true },
    { icon: <Quote size={16} />, label: 'Blockquote', tag: 'blockquote', block: true },
    { icon: <Pilcrow size={16} />, label: 'Paragraph', tag: 'p', block: true },
];

const CONTENT_BLOCKS: ContentBlock[] = [
    {
        icon: <Lightbulb size={16} />,
        label: 'Info Box',
        description: 'Highlight key information (Good to Know)',
        template:
            '\n<div class="info-box">\n  <div class="info-box-icon">💡</div>\n  <div class="info-box-content">\n    <strong>Good to Know:</strong>\n    <p>Your important insight here...</p>\n  </div>\n</div>\n',
    },
    {
        icon: <MessageSquareQuote size={16} />,
        label: 'Expert Quote',
        description: 'Add a credibility-building expert quote',
        template:
            '\n<blockquote class="expert-quote">\n  <p>"Your expert quote here — emphasizing natural results and personalization."</p>\n  <cite>— Dr. Name, Aesthetic Surgery Specialist</cite>\n</blockquote>\n',
    },
    {
        icon: <HelpCircle size={16} />,
        label: 'Engaging Question',
        description: 'Engage readers with a thought-provoking question',
        template: '\n<p class="article-question">Is this the future of aesthetic medicine?</p>\n',
    },
    {
        icon: <Table2 size={16} />,
        label: 'Comparison Table',
        description: 'Compare procedures, features, or options',
        template:
            '\n<div class="comparison-table-wrapper">\n<table class="comparison-table">\n  <thead>\n    <tr>\n      <th>Procedure</th>\n      <th>Recovery Time</th>\n      <th>Result</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td>Mini facelift</td>\n      <td>7–10 days</td>\n      <td>Natural look</td>\n    </tr>\n    <tr>\n      <td>Fat transfer</td>\n      <td>5–7 days</td>\n      <td>Subtle contouring</td>\n    </tr>\n    <tr>\n      <td>Thread lift</td>\n      <td>3–5 days</td>\n      <td>Gentle lift</td>\n    </tr>\n  </tbody>\n</table>\n</div>\n',
    },
    {
        icon: <FileText size={16} />,
        label: 'Section Summary',
        description: 'Add a brief recap at the end of a section',
        template:
            '\n<div class="section-summary">\n  <strong>In summary:</strong> Your key takeaway from this section goes here.\n</div>\n',
    },
    {
        icon: <ImagePlus size={16} />,
        label: 'Image with Caption',
        description: 'Insert an image with descriptive caption',
        template:
            '\n<figure class="article-figure">\n  <img src="/images/your-image.jpg" alt="Descriptive alt text" width="1600" height="900" loading="lazy" decoding="async" />\n  <figcaption>Image caption — describe what the reader sees</figcaption>\n</figure>\n',
    },
    {
        icon: <Minus size={16} />,
        label: 'Section Break',
        description: 'Visual separator between content sections',
        template: '\n<hr class="section-break" />\n',
    },
];

function highlightKeyword(html: string, keyword: string): string {
    if (!keyword.trim()) return html;
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return html.replace(/(<[^>]*>)|([^<]+)/g, (_match, tag: string, text: string) => {
        if (tag) return tag;
        if (text)
            return text.replace(
                regex,
                '<mark class="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">$1</mark>'
            );
        return '';
    });
}

function ToolbarGroup({ children, label }: { children: React.ReactNode; label: string }) {
    return (
        <div className="flex items-center gap-0.5" role="group" aria-label={label}>
            {children}
        </div>
    );
}

function ToolbarDivider() {
    return <div className="mx-1 h-6 w-px bg-gray-200 dark:bg-gray-600" aria-hidden="true" />;
}

function ToolbarButton({
    icon,
    label,
    onClick,
}: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={label}
            aria-label={label}
            className="rounded p-1.5 text-gray-600 hover:bg-gray-200 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-100 transition-colors"
        >
            {icon}
        </button>
    );
}

function ContentBlockMenu({
    blocks,
    onInsert,
}: {
    blocks: ContentBlock[];
    onInsert: (template: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const handleBlur = useCallback((e: React.FocusEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.relatedTarget as Node)) {
            setOpen(false);
        }
    }, []);

    return (
        <div className="relative" ref={menuRef} onBlur={handleBlur}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="true"
                className="flex items-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 dark:text-blue-300 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 transition-colors"
            >
                + Insert Block
                <ChevronDown
                    size={14}
                    className={`transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {open && (
                <div
                    className="absolute left-0 top-full z-50 mt-1 w-72 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800"
                    role="menu"
                    aria-label="Content blocks"
                >
                    <div className="p-1.5 max-h-80 overflow-y-auto">
                        {blocks.map((block) => (
                            <button
                                key={block.label}
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    onInsert(block.template);
                                    setOpen(false);
                                }}
                                className="flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            >
                                <span className="mt-0.5 flex-shrink-0 text-gray-500 dark:text-gray-400">
                                    {block.icon}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                        {block.label}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
                                        {block.description}
                                    </p>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function RichTextEditor({
    value,
    onChange,
    focusKeyword = '',
    placeholder = 'Start writing your article…\n\nTips for great articles:\n• Use short paragraphs (2–4 lines)\n• Add H2/H3 subheadings every 150–300 words\n• Break info into bullet lists\n• Insert info boxes for key insights\n• Add expert quotes for credibility\n• Use comparison tables when relevant\n• End sections with a brief summary',
}: RichTextEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const insertAtCursor = useCallback(
        (text: string) => {
            const ta = textareaRef.current;
            if (!ta) return;

            const start = ta.selectionStart;
            const end = ta.selectionEnd;
            const newValue = value.slice(0, start) + text + value.slice(end);
            onChange(newValue);

            requestAnimationFrame(() => {
                if (ta) {
                    const newPos = start + text.length;
                    ta.selectionStart = newPos;
                    ta.selectionEnd = newPos;
                    ta.focus();
                }
            });
        },
        [value, onChange]
    );

    const insertTag = useCallback(
        (action: ToolbarAction) => {
            const ta = textareaRef.current;
            if (!ta) return;

            const start = ta.selectionStart;
            const end = ta.selectionEnd;
            const selected = value.slice(start, end);
            const { tag, block } = action;

            let replacement: string;
            if (tag === 'a') {
                const url = 'https://';
                replacement = selected
                    ? `<a href="${url}">${selected}</a>`
                    : `<a href="${url}">link text</a>`;
            } else if (tag === 'ul' || tag === 'ol') {
                const items = selected
                    ? selected
                          .split('\n')
                          .filter((line) => line.trim())
                          .map((line) => `  <li>${line.trim()}</li>`)
                          .join('\n')
                    : '  <li>Item 1</li>\n  <li>Item 2</li>\n  <li>Item 3</li>';
                replacement = `\n<${tag}>\n${items}\n</${tag}>\n`;
            } else if (tag === 'blockquote') {
                replacement = selected
                    ? `\n<blockquote>\n  <p>${selected}</p>\n</blockquote>\n`
                    : '\n<blockquote>\n  <p>Quote text here...</p>\n</blockquote>\n';
            } else if (tag === 'p') {
                replacement = selected
                    ? `\n<p>${selected}</p>\n`
                    : '\n<p>Your paragraph text here (keep it to 2–4 lines).</p>\n';
            } else if (block) {
                replacement = selected
                    ? `\n<${tag}>${selected}</${tag}>\n`
                    : `\n<${tag}>Heading text</${tag}>\n`;
            } else {
                replacement = `<${tag}>${selected || tag}</${tag}>`;
            }

            const newValue = value.slice(0, start) + replacement + value.slice(end);
            onChange(newValue);

            requestAnimationFrame(() => {
                if (ta) {
                    ta.selectionStart = start;
                    ta.selectionEnd = start + replacement.length;
                    ta.focus();
                }
            });
        },
        [value, onChange]
    );

    const previewHtml = focusKeyword ? highlightKeyword(value, focusKeyword) : value;

    return (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700">
            {/* Toolbar */}
            <div
                className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 px-2 py-1.5 dark:border-gray-700 dark:bg-gray-800"
                role="toolbar"
                aria-label="Text formatting"
            >
                {/* Inline formatting */}
                <ToolbarGroup label="Text formatting">
                    {INLINE_ACTIONS.map((action) => (
                        <ToolbarButton
                            key={action.label}
                            icon={action.icon}
                            label={action.label}
                            onClick={() => insertTag(action)}
                        />
                    ))}
                </ToolbarGroup>

                <ToolbarDivider />

                {/* Headings */}
                <ToolbarGroup label="Headings">
                    {HEADING_ACTIONS.map((action) => (
                        <ToolbarButton
                            key={action.label}
                            icon={action.icon}
                            label={action.label}
                            onClick={() => insertTag(action)}
                        />
                    ))}
                </ToolbarGroup>

                <ToolbarDivider />

                {/* Block elements */}
                <ToolbarGroup label="Block elements">
                    {BLOCK_ACTIONS.map((action) => (
                        <ToolbarButton
                            key={action.label}
                            icon={action.icon}
                            label={action.label}
                            onClick={() => insertTag(action)}
                        />
                    ))}
                </ToolbarGroup>

                <ToolbarDivider />

                {/* Content blocks dropdown */}
                <ContentBlockMenu blocks={CONTENT_BLOCKS} onInsert={insertAtCursor} />
            </div>

            {/* Writing tips bar */}
            <div className="border-b border-gray-100 bg-blue-50/50 px-3 py-1.5 dark:border-gray-700 dark:bg-blue-900/10">
                <p className="text-[11px] text-blue-600/80 dark:text-blue-400/70">
                    <strong>Writing tips:</strong> Short paragraphs (2–4 lines) &middot; H2/H3 every
                    150–300 words &middot; Bullet lists for key points &middot; Info boxes for
                    insights &middot; Expert quotes for credibility
                </p>
            </div>

            {/* Editor + Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-x lg:divide-y-0 divide-gray-200 dark:divide-gray-700">
                <div className="relative">
                    <label htmlFor="article-content-editor" className="sr-only">
                        Article content
                    </label>
                    <textarea
                        id="article-content-editor"
                        ref={textareaRef}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        rows={24}
                        className="w-full resize-none bg-transparent p-4 font-mono text-sm leading-relaxed text-gray-900 placeholder-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder-gray-500"
                        aria-label="Article content editor"
                    />
                </div>

                <div className="overflow-auto p-4 max-h-[600px]">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Live Preview
                    </p>
                    {value ? (
                        <div
                            className="news-content-wrapper prose prose-sm max-w-none dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight prose-p:leading-relaxed prose-li:leading-relaxed"
                            aria-label="Content preview with keyword highlights"
                        >
                            <div
                                className="news-content-rich"
                                dangerouslySetInnerHTML={{ __html: previewHtml }}
                            />
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-sm italic text-gray-400">
                                Content preview will appear here…
                            </p>
                            <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50/50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                                    Article structure guide:
                                </p>
                                <ol className="text-xs text-gray-400 dark:text-gray-500 space-y-1 list-decimal list-inside">
                                    <li>Start with a compelling intro paragraph</li>
                                    <li>Add H2 subheading for each main topic</li>
                                    <li>Use short paragraphs (2–4 lines each)</li>
                                    <li>Break key points into bullet lists</li>
                                    <li>Add info boxes for important insights</li>
                                    <li>Include expert quotes for authority</li>
                                    <li>Use comparison tables when helpful</li>
                                    <li>End each section with a brief summary</li>
                                    <li>Ask engaging questions to keep readers scrolling</li>
                                </ol>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
