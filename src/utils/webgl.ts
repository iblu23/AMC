/**
 * Detects WebGL availability without creating a persistent context.
 * Returns true if WebGL 1 or 2 is supported.
 */
export function detectWebGLSupport(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        return gl !== null;
    } catch {
        return false;
    }
}
