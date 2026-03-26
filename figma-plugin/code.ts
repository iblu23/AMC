declare const __html__: string;

interface RgbaColor {
    r: number;
    g: number;
    b: number;
    a?: number;
}

interface SolidPaint {
    type: 'SOLID';
    color: RgbaColor;
    opacity?: number;
    visible?: boolean;
}

interface GradientStop {
    position: number;
    color: RgbaColor;
}

interface GradientPaint {
    type: 'GRADIENT_LINEAR';
    gradientStops: GradientStop[];
    gradientTransform?: [[number, number, number], [number, number, number]];
    opacity?: number;
    visible?: boolean;
}

type Paint = SolidPaint | GradientPaint;

interface Effect {
    type: 'DROP_SHADOW' | 'INNER_SHADOW' | 'LAYER_BLUR' | 'BACKGROUND_BLUR';
    radius: number;
    color?: RgbaColor;
    offset?: { x: number; y: number };
    visible?: boolean;
}

interface FontName {
    family: string;
    style: string;
}

interface TokenPaintDefinition {
    token: string;
    figmaName: string;
    aliases: string[];
    hex?: string;
    gradient?: {
        type: 'LINEAR';
        stops: Array<{
            position: number;
            hex: string;
        }>;
    };
}

interface TokenTextDefinition {
    token: string;
    figmaName: string;
    aliases: string[];
    fontFamily: string;
    fontStyle: string;
    fontSize: number;
    lineHeightPx: number;
    letterSpacing?: number;
}

interface TokenRadiusDefinition {
    token: string;
    value: number;
}

interface FigmaUiLayout {
    direction: 'HORIZONTAL' | 'VERTICAL' | 'NONE';
    padding: [number, number];
    gap: number;
    alignPrimary: 'MIN' | 'MAX' | 'CENTER' | 'SPACE_BETWEEN';
    alignCounter: 'MIN' | 'MAX' | 'CENTER' | 'BASELINE';
    wrap: 'NO_WRAP' | 'WRAP';
}

interface FigmaUiStyles {
    fill?: string;
    fillFallback?: TokenPaintDefinition;
    stroke?: string;
    strokeFallback?: TokenPaintDefinition;
    textFill?: string;
    textFillFallback?: TokenPaintDefinition;
    radius?: string;
    radiusFallback?: number;
    typography?: string;
    typographyFallback?: TokenTextDefinition;
    effects?: Effect[];
}

interface FigmaUiChild {
    type: 'TEXT' | 'FRAME' | 'RECTANGLE';
    name?: string;
    content?: string;
    style?: string;
    styleFallback?: TokenTextDefinition;
    fills?: Paint[];
    strokes?: Paint[];
    effects?: Effect[];
    layout?: FigmaUiLayout;
    styles?: FigmaUiStyles;
    children?: FigmaUiChild[];
}

interface FigmaUiVariant {
    name: string;
    source: 'storybook' | 'manifest';
    sourceFilePath: string;
    category: string;
    layout: FigmaUiLayout;
    styles: FigmaUiStyles;
    children: FigmaUiChild[];
}

interface FigmaUiComponentSet {
    type: 'COMPONENT_SET';
    name: string;
    category: string;
    sourceFilePath: string;
    nodeId: string;
    variants: FigmaUiVariant[];
}

interface FigmaUiDocument {
    version: '1.0';
    timestamp: string;
    versionLabel: string;
    sourceManifest: string;
    mode: 'plugin';
    tokens: {
        paintStyles: TokenPaintDefinition[];
        textStyles: TokenTextDefinition[];
        radius: TokenRadiusDefinition[];
    };
    components: FigmaUiComponentSet[];
    stats: {
        totalComponents: number;
        totalVariants: number;
    };
}

interface PluginMessage {
    type: 'GENERATE_UI';
    data: FigmaUiDocument;
}

interface PaintStyle {
    id: string;
    name: string;
}

interface TextStyle {
    id: string;
    name: string;
}

interface BaseNode {
    name: string;
    x: number;
    y: number;
    setPluginData(key: string, value: string): void;
}

interface ChildrenMixin {
    appendChild(node: SceneNode): void;
}

interface LayoutMixin {
    layoutMode: 'HORIZONTAL' | 'VERTICAL' | 'NONE';
    primaryAxisAlignItems: 'MIN' | 'MAX' | 'CENTER' | 'SPACE_BETWEEN';
    counterAxisAlignItems: 'MIN' | 'MAX' | 'CENTER' | 'BASELINE';
    layoutWrap: 'NO_WRAP' | 'WRAP';
    itemSpacing: number;
    paddingTop: number;
    paddingRight: number;
    paddingBottom: number;
    paddingLeft: number;
}

interface GeometryMixin {
    fills: Paint[];
    strokes: Paint[];
    effects: Effect[];
    cornerRadius: number;
    fillStyleId: string;
    strokeStyleId: string;
}

interface FrameNode extends BaseNode, ChildrenMixin, LayoutMixin, GeometryMixin {
    resize(width: number, height: number): void;
}

interface ComponentNode extends FrameNode {}

interface ComponentSetNode extends BaseNode {
    x: number;
    y: number;
}

interface RectangleNode extends BaseNode, GeometryMixin {
    resize(width: number, height: number): void;
}

interface TextNode extends BaseNode, GeometryMixin {
    characters: string;
    fontName: FontName;
    fontSize: number;
    lineHeight: { unit: 'PIXELS'; value: number };
    letterSpacing: { unit: 'PIXELS'; value: number };
    textStyleId: string;
}

type SceneNode = ComponentNode | FrameNode | RectangleNode | TextNode | ComponentSetNode;

interface PageNode extends ChildrenMixin {}

interface FigmaApi {
    showUI(
        html: string,
        options: { visible: boolean; width?: number; height?: number; themeColors?: boolean }
    ): void;
    ui: {
        onmessage: ((pluginMessage: PluginMessage) => Promise<void> | void) | null;
    };
    closePlugin(message?: string): void;
    notify(message: string, options?: { error?: boolean }): void;
    currentPage: PageNode;
    createComponent(): ComponentNode;
    createFrame(): FrameNode;
    createRectangle(): RectangleNode;
    createText(): TextNode;
    combineAsVariants(nodes: ComponentNode[], parent: PageNode): ComponentSetNode;
    getLocalPaintStyles(): PaintStyle[];
    getLocalTextStyles(): TextStyle[];
    loadFontAsync(fontName: FontName): Promise<void>;
}

declare const figma: FigmaApi;

const DEFAULT_FONT: FontName = { family: 'Inter', style: 'Regular' };
const SEMIBOLD_FONT: FontName = { family: 'Inter', style: 'Semi Bold' };

figma.showUI(__html__, { visible: true, width: 420, height: 540, themeColors: true });

figma.ui.onmessage = async (message) => {
    if (message.type !== 'GENERATE_UI') {
        return;
    }

    try {
        await generateUi(message.data);
        figma.closePlugin(`Generated ${message.data.stats.totalComponents} component sets`);
    } catch (error) {
        const detail = error instanceof Error ? error.message : 'Unknown plugin error';
        figma.notify(detail, { error: true });
        figma.closePlugin(detail);
    }
};

async function generateUi(document: FigmaUiDocument): Promise<void> {
    let nextY = 64;

    for (const component of document.components) {
        const componentSet = await createComponentSet(component, document);
        componentSet.x = 64;
        componentSet.y = nextY;
        nextY += 240;
    }
}

async function createComponentSet(
    definition: FigmaUiComponentSet,
    document: FigmaUiDocument
): Promise<ComponentSetNode> {
    const components: ComponentNode[] = [];

    for (const variant of definition.variants) {
        const component = figma.createComponent();
        component.name = variant.name;
        component.setPluginData('sourceFilePath', variant.sourceFilePath);
        component.setPluginData('category', variant.category);

        applyAutoLayout(component, variant.layout);
        await applyStyles(component, variant.styles, document);

        for (const child of variant.children) {
            const node = await createChild(child, document);
            component.appendChild(node);
        }

        components.push(component);
    }

    const set = figma.combineAsVariants(components, figma.currentPage);
    set.name = definition.name;
    set.setPluginData('nodeId', definition.nodeId);
    set.setPluginData('sourceFilePath', definition.sourceFilePath);
    return set;
}

function applyAutoLayout(node: FrameNode | ComponentNode, layout: FigmaUiLayout): void {
    node.layoutMode = layout.direction;
    node.primaryAxisAlignItems = layout.alignPrimary;
    node.counterAxisAlignItems = layout.alignCounter;
    node.layoutWrap = layout.wrap;
    node.paddingTop = layout.padding[0];
    node.paddingBottom = layout.padding[0];
    node.paddingLeft = layout.padding[1];
    node.paddingRight = layout.padding[1];
    node.itemSpacing = layout.gap;
}

async function applyStyles(
    node: GeometryMixin & BaseNode,
    styles: FigmaUiStyles,
    document: FigmaUiDocument
): Promise<void> {
    if (styles.fill) {
        const styleId = resolvePaintStyleId(styles.fill, styles.fillFallback, document);
        if (styleId) {
            node.fillStyleId = styleId;
        } else if (styles.fillFallback) {
            node.fills = [toPaint(styles.fillFallback)];
        }
    }

    if (styles.stroke) {
        const styleId = resolvePaintStyleId(styles.stroke, styles.strokeFallback, document);
        if (styleId) {
            node.strokeStyleId = styleId;
        } else if (styles.strokeFallback) {
            node.strokes = [toPaint(styles.strokeFallback)];
        }
    }

    if (styles.radiusFallback !== undefined) {
        node.cornerRadius = styles.radiusFallback;
    }

    if (styles.effects) {
        node.effects = styles.effects;
    }

    if (styles.fill) {
        node.setPluginData('fillToken', styles.fill);
    }
    if (styles.typography) {
        node.setPluginData('typographyToken', styles.typography);
    }
}

async function createChild(child: FigmaUiChild, document: FigmaUiDocument): Promise<SceneNode> {
    if (child.type === 'TEXT') {
        return createTextChild(child, document);
    }

    if (child.type === 'RECTANGLE') {
        const rectangle = figma.createRectangle();
        rectangle.name = child.name ?? 'Rectangle';
        rectangle.resize(120, 48);
        if (child.styles) {
            await applyStyles(rectangle, child.styles, document);
        } else {
            rectangle.fills = child.fills ?? [];
            rectangle.strokes = child.strokes ?? [];
            rectangle.effects = child.effects ?? [];
        }
        return rectangle;
    }

    const frame = figma.createFrame();
    frame.name = child.name ?? 'Frame';
    if (child.layout) {
        applyAutoLayout(frame, child.layout);
    }
    if (child.styles) {
        await applyStyles(frame, child.styles, document);
    } else {
        frame.fills = child.fills ?? [];
        frame.strokes = child.strokes ?? [];
        frame.effects = child.effects ?? [];
    }

    for (const nestedChild of child.children ?? []) {
        frame.appendChild(await createChild(nestedChild, document));
    }

    return frame;
}

async function createTextChild(child: FigmaUiChild, document: FigmaUiDocument): Promise<TextNode> {
    const text = figma.createText();
    const fallback = child.styleFallback ?? document.tokens.textStyles[0];
    const fontName = fallback.fontStyle.toLowerCase().includes('semi')
        ? SEMIBOLD_FONT
        : DEFAULT_FONT;

    await figma.loadFontAsync(fontName);
    text.name = child.name ?? 'Text';
    text.fontName = fontName;
    text.characters = child.content ?? '';
    text.fontSize = fallback.fontSize;
    text.lineHeight = { unit: 'PIXELS', value: fallback.lineHeightPx };
    text.letterSpacing = { unit: 'PIXELS', value: fallback.letterSpacing ?? 0 };

    if (child.style) {
        const textStyleId = resolveTextStyleId(child.style, child.styleFallback, document);
        if (textStyleId) {
            text.textStyleId = textStyleId;
        }
    }

    if (child.styles?.textFill) {
        const paintStyleId = resolvePaintStyleId(
            child.styles.textFill,
            child.styles.textFillFallback,
            document
        );
        if (paintStyleId) {
            text.fillStyleId = paintStyleId;
        } else if (child.styles.textFillFallback) {
            text.fills = [toPaint(child.styles.textFillFallback)];
        }
    }

    return text;
}

function resolvePaintStyleId(
    token: string,
    fallback: TokenPaintDefinition | undefined,
    document: FigmaUiDocument
): string | null {
    const localStyles = figma.getLocalPaintStyles();
    const candidates = new Set<string>([token]);

    const tokenDefinition = document.tokens.paintStyles.find((item) => item.token === token);
    for (const alias of tokenDefinition?.aliases ?? []) {
        candidates.add(alias);
    }
    if (tokenDefinition?.figmaName && tokenDefinition.figmaName !== 'UNMAPPED') {
        candidates.add(tokenDefinition.figmaName);
    }
    if (fallback?.figmaName && fallback.figmaName !== 'UNMAPPED') {
        candidates.add(fallback.figmaName);
    }

    const match = localStyles.find((style) => candidates.has(style.name));
    return match?.id ?? null;
}

function resolveTextStyleId(
    token: string,
    fallback: TokenTextDefinition | undefined,
    document: FigmaUiDocument
): string | null {
    const localStyles = figma.getLocalTextStyles();
    const candidates = new Set<string>([token]);

    const tokenDefinition = document.tokens.textStyles.find((item) => item.token === token);
    for (const alias of tokenDefinition?.aliases ?? []) {
        candidates.add(alias);
    }
    if (tokenDefinition?.figmaName) {
        candidates.add(tokenDefinition.figmaName);
    }
    if (fallback?.figmaName) {
        candidates.add(fallback.figmaName);
    }

    const match = localStyles.find((style) => candidates.has(style.name));
    return match?.id ?? null;
}

function toPaint(definition: TokenPaintDefinition): Paint {
    if (definition.gradient) {
        return {
            type: 'GRADIENT_LINEAR',
            gradientStops: definition.gradient.stops.map((stop) => ({
                position: stop.position,
                color: hexToRgb(stop.hex),
            })),
            gradientTransform: [
                [1, 0, 0],
                [0, 1, 0],
            ],
        };
    }

    return {
        type: 'SOLID',
        color: hexToRgb(definition.hex ?? '#000000'),
    };
}

function hexToRgb(hex: string): RgbaColor {
    const normalized = hex.replace('#', '');
    return {
        r: Number.parseInt(normalized.slice(0, 2), 16) / 255,
        g: Number.parseInt(normalized.slice(2, 4), 16) / 255,
        b: Number.parseInt(normalized.slice(4, 6), 16) / 255,
        a: 1,
    };
}
