/** Selection-based inline formatting utilities for contentEditable elements */

export function execInlineCommand(command: string, value?: string): void {
    document.execCommand(command, false, value);
}

export function toggleBold(): void {
    execInlineCommand('bold');
}

export function toggleItalic(): void {
    execInlineCommand('italic');
}

export function toggleUnderline(): void {
    execInlineCommand('underline');
}

export function toggleStrikethrough(): void {
    execInlineCommand('strikeThrough');
}

export function toggleInlineCode(): void {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (range.collapsed) return;

    const parentCode = findAncestor(range.commonAncestorContainer, 'CODE');
    if (parentCode) {
        const text = parentCode.textContent ?? '';
        const textNode = document.createTextNode(text);
        parentCode.parentNode?.replaceChild(textNode, parentCode);
        return;
    }

    const code = document.createElement('code');
    code.className = 'inline-code';
    range.surroundContents(code);
}

export function insertLink(url: string): void {
    execInlineCommand('createLink', url);
}

export function removeLink(): void {
    execInlineCommand('unlink');
}

export function setTextColor(color: string): void {
    execInlineCommand('foreColor', color);
}

export function setHighlightColor(color: string): void {
    execInlineCommand('hiliteColor', color);
}

export function setFontSize(size: string): void {
    execInlineCommand('fontSize', '7');
    const fontElements = document.querySelectorAll('font[size="7"]');
    fontElements.forEach((el) => {
        const span = document.createElement('span');
        span.style.fontSize = size;
        span.innerHTML = el.innerHTML;
        el.parentNode?.replaceChild(span, el);
    });
}

export function clearFormatting(): void {
    execInlineCommand('removeFormat');
}

export function setTextAlign(direction: 'left' | 'center' | 'right' | 'justify'): void {
    const commands: Record<string, string> = {
        left: 'justifyLeft',
        center: 'justifyCenter',
        right: 'justifyRight',
        justify: 'justifyFull',
    };
    execInlineCommand(commands[direction]);
}

function findAncestor(node: Node | null, tagName: string): HTMLElement | null {
    let current = node;
    while (current) {
        if (
            current.nodeType === Node.ELEMENT_NODE &&
            (current as HTMLElement).tagName === tagName.toUpperCase()
        ) {
            return current as HTMLElement;
        }
        current = current.parentNode;
    }
    return null;
}

export function getActiveFormats(): Set<string> {
    const formats = new Set<string>();

    try {
        if (document.queryCommandState('bold')) formats.add('bold');
        if (document.queryCommandState('italic')) formats.add('italic');
        if (document.queryCommandState('underline')) formats.add('underline');
        if (document.queryCommandState('strikeThrough')) formats.add('strikethrough');
    } catch {
        // queryCommandState may throw in some browsers
    }

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (findAncestor(range.commonAncestorContainer, 'CODE')) {
            formats.add('code');
        }
        if (findAncestor(range.commonAncestorContainer, 'A')) {
            formats.add('link');
        }
    }

    return formats;
}

export function getCurrentLink(): string | null {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const anchor = findAncestor(sel.getRangeAt(0).commonAncestorContainer, 'A');
    return anchor?.getAttribute('href') ?? null;
}

export function hasSelection(): boolean {
    const sel = window.getSelection();
    return Boolean(sel && !sel.isCollapsed && sel.toString().trim().length > 0);
}

export function getSelectionRect(): DOMRect | null {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    return sel.getRangeAt(0).getBoundingClientRect();
}
