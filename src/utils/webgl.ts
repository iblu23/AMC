export interface WebGLCapabilities {
    supported: boolean;
    webgl2: boolean;
    renderer: string | null;
    maxTextureSize: number;
}

let cachedCapabilities: WebGLCapabilities | null = null;

function tryGetContext(
    canvas: HTMLCanvasElement
): WebGLRenderingContext | WebGL2RenderingContext | null {
    return (canvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        canvas.getContext('webgl', { powerPreference: 'high-performance' }) ||
        canvas.getContext('experimental-webgl')) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
}

export function detectWebGLCapabilities(): WebGLCapabilities {
    if (typeof window === 'undefined') {
        return {
            supported: false,
            webgl2: false,
            renderer: null,
            maxTextureSize: 0,
        };
    }

    if (cachedCapabilities) {
        return cachedCapabilities;
    }

    try {
        const canvas = document.createElement('canvas');
        const webgl2 = !!canvas.getContext('webgl2');
        const gl = tryGetContext(canvas);

        if (!gl) {
            cachedCapabilities = {
                supported: false,
                webgl2: false,
                renderer: null,
                maxTextureSize: 0,
            };
            return cachedCapabilities;
        }

        const renderer = String(gl.getParameter(gl.RENDERER) ?? 'unknown');
        const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 0);

        cachedCapabilities = {
            supported: true,
            webgl2,
            renderer,
            maxTextureSize,
        };
        return cachedCapabilities;
    } catch {
        cachedCapabilities = {
            supported: false,
            webgl2: false,
            renderer: null,
            maxTextureSize: 0,
        };
        return cachedCapabilities;
    }
}

/**
 * Detects WebGL availability without creating a persistent context.
 * Returns true if WebGL 1 or 2 is supported.
 */
export function detectWebGLSupport(): boolean {
    return detectWebGLCapabilities().supported;
}
