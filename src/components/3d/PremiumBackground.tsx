'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import {
    AmbientLight,
    Clock,
    Color,
    DoubleSide,
    Mesh,
    PerspectiveCamera,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    WebGLRenderer,
} from 'three';
import { usePerformanceMode } from '@/hooks/useReducedMotion';

// Vertex shader for flowing wave lines
const WAVE_VERTEX = `
  varying vec2 vUv;
  varying vec3 vPosition;

  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Fragment shader creating flowing contour wave lines
const WAVE_FRAGMENT = `
  precision mediump float;
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorLight;
  uniform vec3 uColorMid;
  uniform vec3 uColorDark;
  uniform float uWaveOffset;
  uniform float uWaveScale;
  uniform float uLineThickness;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m;
    m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = vUv;
    float time = uTime * 0.15;
    float distortX = snoise(vec2(uv.y * 2.0 + uWaveOffset, time * 0.3)) * 0.3;
    float distortY = snoise(vec2(uv.x * 1.5 + uWaveOffset * 2.0, time * 0.4)) * 0.2;
    vec2 waveUv = uv;
    waveUv.x += distortX + uv.y * 0.5;
    waveUv.y += distortY;
    float wave1 = sin(waveUv.x * uWaveScale + waveUv.y * 3.0 + time * 0.5 + uWaveOffset) * 0.5 + 0.5;
    float wave2 = sin(waveUv.x * uWaveScale * 0.7 + waveUv.y * 2.5 - time * 0.3 + uWaveOffset * 1.5) * 0.5 + 0.5;
    float wave3 = sin(waveUv.x * uWaveScale * 1.3 + waveUv.y * 3.5 + time * 0.4 + uWaveOffset * 0.7) * 0.5 + 0.5;
    float lineFreq = 12.0;
    float line1 = abs(fract(wave1 * lineFreq) - 0.5) * 2.0;
    float line2 = abs(fract(wave2 * lineFreq * 0.8) - 0.5) * 2.0;
    float line3 = abs(fract(wave3 * lineFreq * 0.6) - 0.5) * 2.0;
    float thickness = uLineThickness;
    line1 = smoothstep(0.0, thickness, line1);
    line2 = smoothstep(0.0, thickness * 0.8, line2);
    line3 = smoothstep(0.0, thickness * 0.6, line3);
    float combinedWave = (wave1 + wave2 + wave3) / 3.0;
    vec3 color = uColorLight;
    color = mix(color, uColorMid, (1.0 - combinedWave) * 0.6);
    color = mix(color, uColorDark, pow(1.0 - combinedWave, 3.0) * 0.4);
    float lineOverlay = (line1 * 0.3 + line2 * 0.25 + line3 * 0.2);
    color = mix(color, uColorDark, (1.0 - lineOverlay) * 0.15);
    float highlight = pow(combinedWave, 2.0) * 0.3;
    color = mix(color, uColorLight, highlight);
    float edgeFade = smoothstep(0.0, 0.15, uv.x) * smoothstep(1.0, 0.85, uv.x);
    edgeFade *= smoothstep(0.0, 0.15, uv.y) * smoothstep(1.0, 0.85, uv.y);
    gl_FragColor = vec4(color, uOpacity * edgeFade);
  }
`;

// ── Helpers ──────────────────────────────────────────────────────────

interface WaveConfig {
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
    colors: { light: Color; mid: Color; dark: Color };
    opacity: number;
    waveOffset: number;
    waveScale: number;
    lineThickness: number;
}

function readThemeColors(): {
    colorLight: string;
    colorMid: string;
    colorDark: string;
    colorWarm: string;
    fallbackVia: string;
    bgOpacity: number;
} {
    const root = getComputedStyle(document.documentElement);
    return {
        colorLight: root.getPropertyValue('--premium-bg-light').trim() || '#ffffff',
        colorMid: root.getPropertyValue('--premium-bg-mid').trim() || '#e0d5cc',
        colorDark: root.getPropertyValue('--premium-bg-dark').trim() || '#a08a78',
        colorWarm: root.getPropertyValue('--premium-bg-warm').trim() || '#B29B89',
        fallbackVia: root.getPropertyValue('--premium-bg-fallback-via').trim() || '#e0d5cc',
        bgOpacity: parseFloat(root.getPropertyValue('--premium-bg-opacity').trim()) || 0.7,
    };
}

function createWaveMesh(
    scene: Scene,
    config: WaveConfig
): { mesh: Mesh; geometry: PlaneGeometry; material: ShaderMaterial } {
    const geometry = new PlaneGeometry(40, 40, 1, 1);
    const material = new ShaderMaterial({
        vertexShader: WAVE_VERTEX,
        fragmentShader: WAVE_FRAGMENT,
        uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: config.opacity },
            uColorLight: { value: config.colors.light },
            uColorMid: { value: config.colors.mid },
            uColorDark: { value: config.colors.dark },
            uWaveOffset: { value: config.waveOffset },
            uWaveScale: { value: config.waveScale },
            uLineThickness: { value: config.lineThickness },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
    });

    const mesh = new Mesh(geometry, material);
    mesh.position.set(...config.position);
    mesh.rotation.set(...config.rotation);
    mesh.scale.set(...config.scale);
    scene.add(mesh);
    return { mesh, geometry, material };
}

// ── Fallback (CSS-only) ─────────────────────────────────────────────

export function PremiumBackgroundFallback() {
    return (
        <div
            className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
            style={{
                background:
                    'linear-gradient(135deg, #ffffff 0%, #e0d5cc 40%, #d5c8bc 70%, #e0d5cc 85%, #ffffff 100%)',
            }}
        >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(232,223,240,0.6)_0%,transparent_50%)]" />
        </div>
    );
}

// ── Main 3D Component ───────────────────────────────────────────────

export const PremiumBackground = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<WebGLRenderer | null>(null);
    const cameraRef = useRef<PerspectiveCamera | null>(null);
    const rafRef = useRef<number | null>(null);
    const isRunningRef = useRef(false);
    const wavesRef = useRef<{ mesh: Mesh; geometry: PlaneGeometry; material: ShaderMaterial }[]>(
        []
    );

    const { isMobile, shouldDisable3D } = usePerformanceMode();

    // Stable resize handler — reads refs, never stale
    const handleResize = useCallback(() => {
        const renderer = rendererRef.current;
        const cam = cameraRef.current;
        if (!renderer) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (cam) {
            cam.aspect = w / h;
            cam.updateProjectionMatrix();
        }
        renderer.setSize(w, h);
    }, []);

    useEffect(() => {
        if (!containerRef.current || shouldDisable3D) return;

        // Guard: WebGL support
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) return;

        const container = containerRef.current;

        // Read theme CSS vars
        const colors = readThemeColors();

        const colorLight = new Color(colors.colorLight);
        const colorMid = new Color(colors.colorMid);
        const colorDark = new Color(colors.colorDark);
        const colorWarm = new Color(colors.colorWarm);
        const fallbackVia = new Color(colors.fallbackVia);

        // Scene
        const scene = new Scene();
        const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.set(0, 0, 20);

        // Renderer
        const renderer = new WebGLRenderer({
            alpha: true,
            antialias: !isMobile,
            powerPreference: 'high-performance',
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2));

        const canvas = renderer.domElement;
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
        container.appendChild(canvas);
        rendererRef.current = renderer;
        cameraRef.current = camera;

        // Wave layers — each gets its own geometry (safe disposal)
        const waves: typeof wavesRef.current = [];

        waves.push(
            createWaveMesh(scene, {
                position: [0, 0, -5],
                rotation: [-0.2, 0, -0.15],
                scale: [2, 2, 1],
                colors: { light: colorLight, mid: colorMid, dark: colorDark },
                opacity: colors.bgOpacity,
                waveOffset: 0,
                waveScale: 4.0,
                lineThickness: 0.4,
            })
        );

        waves.push(
            createWaveMesh(scene, {
                position: [5, -3, -10],
                rotation: [-0.3, 0.1, -0.1],
                scale: [2.5, 2.5, 1],
                colors: { light: colorLight, mid: colorWarm, dark: colorDark },
                opacity: colors.bgOpacity * 0.7,
                waveOffset: 2.5,
                waveScale: 3.5,
                lineThickness: 0.35,
            })
        );

        waves.push(
            createWaveMesh(scene, {
                position: [-5, 5, -15],
                rotation: [-0.25, -0.1, 0.1],
                scale: [3, 3, 1],
                colors: { light: fallbackVia, mid: colorWarm, dark: colorDark },
                opacity: colors.bgOpacity * 0.5,
                waveOffset: 5.0,
                waveScale: 3.0,
                lineThickness: 0.3,
            })
        );

        wavesRef.current = waves;

        // Ambient light
        const ambientLight = new AmbientLight(0xffffff, 0.9);
        scene.add(ambientLight);

        // Animation — clock created here (not in render), fresh per mount
        const clock = new Clock();

        const animate = () => {
            if (!isRunningRef.current) return;
            const elapsed = clock.getElapsedTime();

            for (const { material } of waves) {
                material.uniforms.uTime.value = elapsed;
            }

            renderer.render(scene, camera);
            rafRef.current = requestAnimationFrame(animate);
        };

        const start = () => {
            if (isRunningRef.current) return;
            isRunningRef.current = true;
            rafRef.current = requestAnimationFrame(animate);
        };

        const stop = () => {
            isRunningRef.current = false;
            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };

        const handleVisibility = () => {
            if (document.hidden) stop();
            else start();
        };

        start();

        window.addEventListener('resize', handleResize, { passive: true });
        document.addEventListener('visibilitychange', handleVisibility);

        // Cleanup — safe for React 19 strict-mode double-mount
        return () => {
            window.removeEventListener('resize', handleResize);
            document.removeEventListener('visibilitychange', handleVisibility);
            stop();

            // Dispose each wave's own geometry + material
            for (const { mesh, geometry, material } of waves) {
                scene.remove(mesh);
                geometry.dispose();
                material.dispose();
            }
            wavesRef.current = [];

            scene.remove(ambientLight);
            ambientLight.dispose();

            renderer.dispose();
            renderer.forceContextLoss();

            if (canvas.parentNode === container) {
                container.removeChild(canvas);
            }

            rendererRef.current = null;
            cameraRef.current = null;
        };
    }, [isMobile, shouldDisable3D, handleResize]);

    if (shouldDisable3D) {
        return <PremiumBackgroundFallback />;
    }

    return (
        <div
            ref={containerRef}
            className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
            style={{
                background:
                    'linear-gradient(135deg, #ffffff 0%, #e0d5cc 30%, #d5c8bc 55%, #e0d5cc 80%, #ffffff 100%)',
            }}
        >
            {/* Very subtle noise texture */}
            <div
                className="absolute inset-0 opacity-[0.02] pointer-events-none mix-blend-overlay"
                style={{
                    backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
                }}
            />
        </div>
    );
};

export default PremiumBackground;
