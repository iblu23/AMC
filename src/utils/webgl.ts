export interface WebGLCapabilities {
    supported: boolean;
    webgl2: boolean;
    renderer: string | null;
    maxTextureSize: number;
}

function tryGetContext(canvas: HTMLCanvasElement): WebGLRenderingContext | WebGL2RenderingContext | null {
    return (
        canvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        canvas.getContext('webgl', { powerPreference: 'high-performance' }) ||
        canvas.getContext('experimental-webgl')
    ) as WebGLRenderingContext | WebGL2RenderingContext | null;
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

    try {
        const canvas = document.createElement('canvas');
        const webgl2 = !!canvas.getContext('webgl2');
        const gl = tryGetContext(canvas);

        if (!gl) {
            return {
                supported: false,
                webgl2: false,
                renderer: null,
                maxTextureSize: 0,
            };
        }

        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = debugInfo
            ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
            : String(gl.getParameter(gl.RENDERER) ?? 'unknown');
        const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) ?? 0);

        const loseContext = gl.getExtension('WEBGL_lose_context');
        loseContext?.loseContext();

        return {
            supported: true,
            webgl2,
            renderer,
            maxTextureSize,
        };
    } catch {
        return {
            supported: false,
            webgl2: false,
            renderer: null,
            maxTextureSize: 0,
        };
    }
}

/**
 * Detects WebGL availability without creating a persistent context.
 * Returns true if WebGL 1 or 2 is supported.
 */
export function detectWebGLSupport(): boolean {
    return detectWebGLCapabilities().supported;
}
