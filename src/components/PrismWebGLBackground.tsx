import { logger } from '@/lib/client-logger';
import { useEffect, useRef, useCallback, memo, useMemo } from 'react';
import { usePerformanceMode } from '../hooks/useReducedMotion';

// ─── Shader Sources ───────────────────────────────────────────────────────────

const VERTEX_SHADER = `
attribute vec2 position;
void main() {
    gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_MOBILE = `
precision mediump float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorWarm;

#define PI 3.14159265359
#define MAX_STEPS 40
#define MAX_DIST 30.0
#define SURF_DIST 0.01

float hash(float n) {
    return fract(sin(n) * 43758.5453123);
}

mat2 rot(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
}

float sdOctahedron(vec3 p, float s) {
    p = abs(p);
    float m = p.x + p.y + p.z - s;
    return m * 0.57735027;
}

float map(vec3 p) {
    vec2 m = (uMouse - 0.5) * 2.0;
    p.xy += m * 0.3;
    p.xz *= rot(uTime * 0.1);
    p.xy *= rot(uTime * 0.06);
    
    float d = sdOctahedron(p, 1.8);
    return d;
}

vec3 getNormal(vec3 p) {
    vec2 e = vec2(0.01, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}

float raymarch(vec3 ro, vec3 rd) {
    float t = 0.0;
    for(int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * t;
        float d = map(p);
        if(abs(d) < SURF_DIST || t > MAX_DIST) break;
        t += d * 0.8;
    }
    return t;
}

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
    vec2 m = (uMouse - 0.5) * 0.4;
    vec3 ro = vec3(m.x * 2.0, m.y * 2.0, 5.0);
    vec3 rd = normalize(vec3(uv, -1.0));
    
    float t = raymarch(ro, rd);
    vec3 color = vec3(0.0);
    
    if(t < MAX_DIST) {
        vec3 p = ro + rd * t;
        vec3 normal = getNormal(p);
        vec3 viewDir = normalize(ro - p);
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.0);
        
        color = mix(uColorPrimary, uColorAccent, fresnel * 0.5);
        color = mix(color, vec3(1.0, 0.95, 0.85), 0.35); // Mix in white/golden-beige
        color += fresnel * uColorWarm * 0.6;
        color *= 1.3; // Overall brightness boost
    }
    
    gl_FragColor = vec4(color, 0.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorWarm;

#define PI 3.14159265359
#define TAU 6.28318530718
#define MAX_STEPS 80
#define MAX_DIST 50.0
#define SURF_DIST 0.001

// Mobile optimization - will be replaced at runtime
#define QUALITY_SCALE 1.0

float hash(float n) {
    return fract(sin(n) * 43758.5453123);
}

mat2 rot(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
}

float sdOctahedron(vec3 p, float s) {
    p = abs(p);
    float m = p.x + p.y + p.z - s;
    vec3 q;
    if(3.0 * p.x < m) q = p.xyz;
    else if(3.0 * p.y < m) q = p.yzx;
    else if(3.0 * p.z < m) q = p.zxy;
    else return m * 0.57735027;
    float k = clamp(0.5 * (q.z - q.y + s), 0.0, s);
    return length(vec3(q.x, q.y - s + k, q.z - k));
}

float sdTriPrism(vec3 p, vec2 h) {
    vec3 q = abs(p);
    return max(q.z - h.y, max(q.x * 0.866025 + p.y * 0.5, -p.y) - h.x * 0.5);
}

float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
    return -smin(-a, -b, k);
}

float map(vec3 p) {
    vec2 m = (uMouse - 0.5) * 2.5;
    p.xy += m * 0.4;
    p.xz *= rot(uTime * 0.12);
    p.xy *= rot(uTime * 0.08);

    float d = 100.0;

    vec3 p1 = p;
    p1.yz *= rot(uTime * 0.15);

    float core_distort = sin(p1.x * 3.0 + uTime) * sin(p1.y * 3.0 + uTime) * sin(p1.z * 3.0 + uTime) * 0.1;
    float core = sdOctahedron(p1, 1.6) + core_distort;

    vec3 p2 = p1;
    p2.xy *= rot(PI * 0.25 + uTime * 0.2);
    float prism = sdTriPrism(p2, vec2(1.4, 2.0));
    core = smax(core, -prism, 0.2);

    d = core;

    float k_blend = 0.2 + 0.15 * (0.5 + 0.5 * sin(uTime * 1.5));

    for(int i = 0; i < 4; i++) {
        float fi = float(i);
        float angle = fi * TAU / 4.0 + uTime * 0.3;
        float radius = 3.0 + 0.3 * sin(uTime * 0.4 + fi);

        vec3 pos = vec3(
            cos(angle) * radius,
            sin(angle * 0.7) * 1.0,
            sin(angle) * radius
        );

        vec3 po = p - pos;
        po.xy *= rot(uTime * 0.5 + fi);

        float sat_distort = sin(po.x * 5.0 + fi) * sin(po.y * 5.0 + fi) * sin(po.z * 5.0 + fi) * 0.05;
        float satellite = sdOctahedron(po, 0.4) + sat_distort;

        d = smin(d, satellite, k_blend);
    }

    return d;
}

vec3 getNormal(vec3 p) {
    vec2 e = vec2(0.001, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}

float raymarch(vec3 ro, vec3 rd) {
    float t = 0.0;
    for(int i = 0; i < MAX_STEPS; i++) {
        vec3 p = ro + rd * t;
        float d = map(p);
        if(abs(d) < SURF_DIST || t > MAX_DIST) break;
        t += d * 0.7;
    }
    return t;
}

vec3 getBackground(vec3 rd) {
    // Return transparent black - invisible to human eye but still feeds refraction
    return vec3(0.0);
}

void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);

    vec2 m = (uMouse - 0.5) * 0.5;
    vec3 ro = vec3(m.x * 2.0, m.y * 2.0, 5.5);
    vec3 rd = normalize(vec3(uv, -1.0));

    rd.xy *= rot(m.x * 0.2);
    rd.yz *= rot(m.y * 0.2);

    float t = raymarch(ro, rd);

    vec3 color = vec3(0.0);

    if(t < MAX_DIST) {
        vec3 p = ro + rd * t;
        vec3 normal = getNormal(p);
        vec3 viewDir = normalize(ro - p);

        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

        // ─── 3-channel chromatic aberration refraction (PRISM palette) ───
        float ior = 1.5;
        vec3 refractDir = refract(rd, normal, 1.0 / ior);

        if(length(refractDir) > 0.0) {
            float t2 = raymarch(p - normal * 0.01, refractDir);

            if(t2 < MAX_DIST) {
                vec3 p2 = p - normal * 0.01 + refractDir * t2;
                vec3 normal2 = getNormal(p2);

                vec3 r = refract(refractDir, -normal2, ior - 0.2);
                vec3 g = refract(refractDir, -normal2, ior);
                vec3 b = refract(refractDir, -normal2, ior + 0.2);

                vec3 bgR = getBackground(r) * vec3(1.4, 0.7, 0.7);
                vec3 bgG = getBackground(g) * vec3(0.7, 1.4, 0.8);
                vec3 bgB = getBackground(b) * vec3(0.7, 0.8, 1.4);

                color = vec3(bgR.x, bgG.y, bgB.z);
                color = pow(color, vec3(0.7)) * 5.0;

            } else {
                color = getBackground(refractDir) * 2.0;
            }
        }

        // ─── Specular highlight ───────────────────────────────────────────
        vec3 lightDir = normalize(vec3(1.0, 1.0, -1.0));
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normal, halfDir), 0.0), 150.0);
        color += spec * vec3(1.0, 1.0, 1.0) * 3.5;

        // ─── Fresnel rim: cycling rainbow tinted with theme ──────────────
        vec3 fresnelColor = vec3(
            0.5 + 0.5 * sin(fresnel * TAU + uTime),
            0.5 + 0.5 * sin(fresnel * TAU + uTime + TAU / 3.0),
            0.5 + 0.5 * sin(fresnel * TAU + uTime + TAU * 2.0 / 3.0)
        );
        fresnelColor = mix(fresnelColor, uColorPrimary, 0.25);
        color += fresnel * fresnelColor * 1.2;

        // ─── Edge glow (cool blue tinted with accent) ────────────────────
        float edge = pow(1.0 - abs(dot(viewDir, normal)), 4.0);
        vec3 edgeColor = mix(vec3(0.9, 0.85, 0.8), uColorAccent, 0.5); // Shifted from cool blue to warm beige/white
        color += edge * edgeColor * 0.9;

        // ─── Subsurface scattering (warm rose tinted with theme) ─────────
        float sss = pow(max(dot(-normal, lightDir), 0.0), 2.0);
        vec3 sssColor = mix(vec3(1.0, 0.9, 0.7), uColorWarm, 0.5); // Shifted to golden beige
        color += sss * sssColor * 0.7;

    } else {
        color = getBackground(rd);
    }

    // ─── Vignette ───────────────────────────────────────────────────────
    float vignette = 1.0 - length(uv) * 0.4;
    vignette = smoothstep(0.3, 1.0, vignette);
    color *= vignette;

    // ─── Color grade (PRISM palette tint) ────────────────────────────────
    color *= vec3(1.15, 1.10, 0.95); // Increased red/green for warmer beige/white tint

    // ─── Tone mapping + brightness ───────────────────────────────────────
    color = pow(color, vec3(0.85)); // slightly lower gamma for brighter midtones
    color *= 1.35; // increased overall brightness

    gl_FragColor = vec4(color, 0.0);
}
`;

// ─── Helper: parse "r, g, b" CSS variable string to normalized [0..1] vec3 ──

function parseCSSRgb(cssValue: string): [number, number, number] {
    const parts = cssValue.split(',').map((s) => parseFloat(s.trim()));
    if (parts.length >= 3 && parts.every((n) => !isNaN(n))) {
        return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
    }
    return [0.5, 0.3, 0.6]; // fallback muted purple
}

// ─── Component ────────────────────────────────────────────────────────────────

interface PrismWebGLBackgroundProps {
    className?: string;
    style?: React.CSSProperties;
}

const PrismWebGLBackground = memo(({ className = '', style }: PrismWebGLBackgroundProps) => {
    const { shouldDisable3D, shouldReduceAnimations } = usePerformanceMode();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const glRef = useRef<WebGLRenderingContext | null>(null);
    const programRef = useRef<WebGLProgram | null>(null);
    const rafRef = useRef<number>(0);
    const timeoutRef = useRef<number>(0);
    const mouseRef = useRef({ x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 });
    const startTimeRef = useRef(Date.now());
    const uniformsRef = useRef<{
        uTime: WebGLUniformLocation | null;
        uResolution: WebGLUniformLocation | null;
        uMouse: WebGLUniformLocation | null;
        uColorPrimary: WebGLUniformLocation | null;
        uColorAccent: WebGLUniformLocation | null;
        uColorWarm: WebGLUniformLocation | null;
    }>({
        uTime: null,
        uResolution: null,
        uMouse: null,
        uColorPrimary: null,
        uColorAccent: null,
        uColorWarm: null,
    });

    const isMobile = useMemo(() => {
        if (typeof window === 'undefined') return false;
        return window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    }, []);

    const createShader = useCallback(
        (gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null => {
            const shader = gl.createShader(type);
            if (!shader) return null;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                logger.error('Shader compile error:', { error: gl.getShaderInfoLog(shader) });
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        },
        []
    );

    const createProgram = useCallback(
        (gl: WebGLRenderingContext, vs: WebGLShader, fs: WebGLShader): WebGLProgram | null => {
            const program = gl.createProgram();
            if (!program) return null;
            gl.attachShader(program, vs);
            gl.attachShader(program, fs);
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
                logger.error('Program link error:', { error: gl.getProgramInfoLog(program) });
                gl.deleteProgram(program);
                return null;
            }
            return program;
        },
        []
    );

    // Read theme colors from CSS custom properties
    const readThemeColors = useCallback(() => {
        const s = getComputedStyle(document.documentElement);
        const primary = parseCSSRgb(s.getPropertyValue('--primary-rgb') || '140, 80, 160');
        const accent = parseCSSRgb(s.getPropertyValue('--accent-rgb') || '180, 150, 100');
        const warm = parseCSSRgb(s.getPropertyValue('--warm-rgb') || '200, 160, 120');
        return { primary, accent, warm };
    }, []);

    useEffect(() => {
        // Respect user/device performance preferences: skip heavy WebGL when disabled
        if (shouldDisable3D) {
            return;
        }

        const canvas = canvasRef.current;
        if (!canvas) return;

        const gl =
            canvas.getContext('webgl', {
                alpha: true,
                premultipliedAlpha: false,
                antialias: false,
            }) ||
            canvas.getContext('experimental-webgl', {
                alpha: true,
                premultipliedAlpha: false,
                antialias: false,
            });
        if (!gl) {
            logger.warn('WebGL not supported for PrismBackground');
            return;
        }
        glRef.current = gl as WebGLRenderingContext;

        // Create shaders & program - use mobile shader on mobile devices
        const fragmentShader = isMobile ? FRAGMENT_SHADER_MOBILE : FRAGMENT_SHADER;
        const vs = createShader(
            gl as WebGLRenderingContext,
            (gl as WebGLRenderingContext).VERTEX_SHADER,
            VERTEX_SHADER
        );
        const fs = createShader(
            gl as WebGLRenderingContext,
            (gl as WebGLRenderingContext).FRAGMENT_SHADER,
            fragmentShader
        );
        if (!vs || !fs) return;

        const program = createProgram(gl as WebGLRenderingContext, vs, fs);
        if (!program) return;
        programRef.current = program;

        const glCtx = gl as WebGLRenderingContext;

        uniformsRef.current = {
            uTime: glCtx.getUniformLocation(program, 'uTime'),
            uResolution: glCtx.getUniformLocation(program, 'uResolution'),
            uMouse: glCtx.getUniformLocation(program, 'uMouse'),
            uColorPrimary: glCtx.getUniformLocation(program, 'uColorPrimary'),
            uColorAccent: glCtx.getUniformLocation(program, 'uColorAccent'),
            uColorWarm: glCtx.getUniformLocation(program, 'uColorWarm'),
        };

        // Full-screen quad
        const positions = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
        const buf = glCtx.createBuffer();
        glCtx.bindBuffer(glCtx.ARRAY_BUFFER, buf);
        glCtx.bufferData(glCtx.ARRAY_BUFFER, positions, glCtx.STATIC_DRAW);

        const posLoc = glCtx.getAttribLocation(program, 'position');
        glCtx.enableVertexAttribArray(posLoc);
        glCtx.vertexAttribPointer(posLoc, 2, glCtx.FLOAT, false, 0, 0);

        // Resize handler with mobile-aware DPR
        const resize = () => {
            const dpr = isMobile
                ? Math.min(window.devicePixelRatio, 1) // Cap at 1x on mobile
                : Math.min(window.devicePixelRatio, 1.5); // Cap at 1.5x on desktop
            canvas.width = canvas.clientWidth * dpr;
            canvas.height = canvas.clientHeight * dpr;
            glCtx.viewport(0, 0, canvas.width, canvas.height);
        };
        resize();
        window.addEventListener('resize', resize, { passive: true });

        // Pointer tracking (skip on coarse touch to reduce main-thread work)
        const onPointerMove = (e: PointerEvent) => {
            if (e.pointerType === 'touch') return;
            mouseRef.current.targetX = e.clientX / window.innerWidth;
            mouseRef.current.targetY = 1.0 - e.clientY / window.innerHeight;
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        startTimeRef.current = Date.now();
        let colorRefreshCounter = 0;
        let colors = readThemeColors();

        // Render loop with mobile optimization
        const render = () => {
            const t = (Date.now() - startTimeRef.current) * (isMobile ? 0.0005 : 0.001); // Slower on mobile
            const m = mouseRef.current;
            m.x += (m.targetX - m.x) * 0.05;
            m.y += (m.targetY - m.y) * 0.05;

            // Re-read theme colors every ~60 frames (~1s)
            colorRefreshCounter++;
            if (colorRefreshCounter >= 60) {
                colors = readThemeColors();
                colorRefreshCounter = 0;
            }

            glCtx.clearColor(0.0, 0.0, 0.0, 0.0);
            glCtx.clear(glCtx.COLOR_BUFFER_BIT);
            glCtx.useProgram(program);

            glCtx.uniform1f(uniformsRef.current.uTime, t);
            glCtx.uniform2f(uniformsRef.current.uResolution, canvas.width, canvas.height);
            glCtx.uniform2f(uniformsRef.current.uMouse, m.x, m.y);
            glCtx.uniform3f(uniformsRef.current.uColorPrimary, ...colors.primary);
            glCtx.uniform3f(uniformsRef.current.uColorAccent, ...colors.accent);
            glCtx.uniform3f(uniformsRef.current.uColorWarm, ...colors.warm);

            glCtx.drawArrays(glCtx.TRIANGLE_STRIP, 0, 4);
        };

        // When animations should be reduced, render at a lower rate for perf
        const startRenderLoop = () => {
            if (shouldReduceAnimations || isMobile) {
                const fps = isMobile ? 30 : 20; // 30 FPS mobile, 20 FPS reduced motion
                const renderStep = () => {
                    render();
                    timeoutRef.current = window.setTimeout(() => {
                        rafRef.current = requestAnimationFrame(renderStep);
                    }, 1000 / fps);
                };
                rafRef.current = requestAnimationFrame(renderStep);
            } else {
                rafRef.current = requestAnimationFrame(function loop() {
                    render();
                    rafRef.current = requestAnimationFrame(loop);
                });
            }
        };

        startRenderLoop();

        return () => {
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
            }
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onPointerMove);
            if (programRef.current) {
                glCtx.deleteProgram(programRef.current);
            }
        };
    }, [
        createShader,
        createProgram,
        readThemeColors,
        shouldDisable3D,
        shouldReduceAnimations,
        isMobile,
    ]);

    return (
        <canvas
            ref={canvasRef}
            className={className}
            style={{
                display: 'block',
                width: '100%',
                height: '100%',
                ...style,
            }}
        />
    );
});

PrismWebGLBackground.displayName = 'PrismWebGLBackground';

export default PrismWebGLBackground;
