'use client';

import React, { useEffect, useRef } from 'react';
// Optimized Three.js imports - tree-shakable specific imports only
import {
    AmbientLight,
    Color,
    DoubleSide,
    Mesh,
    PerspectiveCamera,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    WebGLRenderer,
} from 'three/src/Three.js';
import { usePerformanceMode } from '@/hooks/useReducedMotion';
import { useHardwareCapabilities } from '@/hooks/useHardwareCapabilities';
import { detectWebGLCapabilities } from '@/utils/webgl';
import type { PremiumQuality } from '../types';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';

export type { PremiumQuality };

interface PremiumBackgroundProps {
    quality?: PremiumQuality;
    onProgress?: (progressPercent: number) => void;
    onReady?: () => void;
    onFailure?: (error: Error) => void;
}

interface RuntimeQualityProfile {
    id: Exclude<PremiumQuality, 'auto'>;
    maxDpr: number;
    targetFps: number;
    waveCount: number;
    antialias: boolean;
    updateStride: number;
}

const QUALITY_PROFILES: Record<Exclude<PremiumQuality, 'auto'>, RuntimeQualityProfile> = {
    low: { id: 'low', maxDpr: 1, targetFps: 30, waveCount: 1, antialias: false, updateStride: 3 },
    medium: {
        id: 'medium',
        maxDpr: 1.5,
        targetFps: 45,
        waveCount: 2,
        antialias: false,
        updateStride: 2,
    },
    high: { id: 'high', maxDpr: 2, targetFps: 60, waveCount: 3, antialias: true, updateStride: 1 },
};

const PREMIUM_BASE_GRADIENT_DESKTOP =
    'linear-gradient(135deg, #ffffff 0%, #f8f4f0 30%, #ebe2d3 55%, #f8f4f0 80%, #ffffff 100%)';
const PREMIUM_BASE_GRADIENT_MOBILE =
    'linear-gradient(135deg, #f2ece4 0%, #ede4d5 30%, #ebe2d3 55%, #ede4d5 80%, #f2ece4 100%)';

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
    color = mix(color, uColorMid, (1.0 - combinedWave) * 0.4);
    color = mix(color, uColorDark, pow(1.0 - combinedWave, 3.0) * 0.15);
    float lineOverlay = (line1 * 0.3 + line2 * 0.25 + line3 * 0.2);
    color = mix(color, uColorDark, (1.0 - lineOverlay) * 0.08);
    float highlight = pow(combinedWave, 2.0) * 0.5;
    color = mix(color, uColorLight, highlight);
    color = mix(color, vec3(1.0, 0.99, 0.97), 0.18);

    float edgeFade = smoothstep(0.0, 0.15, uv.x) * smoothstep(1.0, 0.85, uv.x);
    edgeFade *= smoothstep(0.0, 0.15, uv.y) * smoothstep(1.0, 0.85, uv.y);
    gl_FragColor = vec4(color, uOpacity * edgeFade);
  }
`;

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

function resolveAutoQuality(
    tier: 'high' | 'mid' | 'low',
    isMobile: boolean,
    isLowPower: boolean
): Exclude<PremiumQuality, 'auto'> {
    if (isLowPower) return 'low';
    if (tier === 'high' && !isMobile) return 'high';
    if (tier === 'mid') return 'medium';
    return 'low';
}

function getNetworkPressure(): boolean {
    if (typeof navigator === 'undefined') return false;
    const connection = (
        navigator as Navigator & {
            connection?: { saveData?: boolean; effectiveType?: string };
        }
    ).connection;

    if (!connection) return false;
    if (connection.saveData) return true;
    return connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g';
}

async function getWorkerQualityPenalty(
    cores: number,
    memory: number,
    dpr: number
): Promise<number> {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
        return 0;
    }

    const workerScript = `
        self.onmessage = (event) => {
            const { cores, memory, dpr } = event.data;
            let score = 0;
            for (let i = 0; i < 250000; i++) {
                score += (i % 7) * 0.0000001;
            }
            let penalty = 0;
            if (cores < 4) penalty += 1;
            if (memory < 4) penalty += 1;
            if (dpr > 2) penalty += 1;
            if (score > 0.2) penalty += 1;
            self.postMessage({ penalty });
        };
    `;

    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);

    try {
        const result = await new Promise<number>((resolve) => {
            const worker = new Worker(workerUrl);
            const timeoutId = setTimeout(() => {
                worker.terminate();
                resolve(0);
            }, 180);

            worker.onmessage = (event: MessageEvent<{ penalty: number }>) => {
                clearTimeout(timeoutId);
                worker.terminate();
                resolve(Math.max(0, Math.min(2, event.data.penalty ?? 0)));
            };

            worker.onerror = () => {
                clearTimeout(timeoutId);
                worker.terminate();
                resolve(0);
            };

            worker.postMessage({ cores, memory, dpr });
        });

        return result;
    } finally {
        URL.revokeObjectURL(workerUrl);
    }
}

function stepDownQuality(
    current: Exclude<PremiumQuality, 'auto'>
): Exclude<PremiumQuality, 'auto'> {
    if (current === 'high') return 'medium';
    if (current === 'medium') return 'low';
    return 'low';
}

export const PremiumBackground = ({
    quality = 'auto',
    onProgress,
    onReady,
    onFailure,
}: PremiumBackgroundProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<WebGLRenderer | null>(null);
    const cameraRef = useRef<PerspectiveCamera | null>(null);
    const rafRef = useRef<number | null>(null);
    const runtimeQualityRef = useRef<Exclude<PremiumQuality, 'auto'>>('medium');
    const isRunningRef = useRef(false);

    const { isMobile, shouldDisable3D, isLowPower } = usePerformanceMode();
    const hardware = useHardwareCapabilities();

    useEffect(() => {
        if (!containerRef.current || shouldDisable3D) return;

        let cancelled = false;
        onProgress?.(8);

        const initialize = async () => {
            const capabilities = detectWebGLCapabilities();
            if (!capabilities.supported) {
                onFailure?.(new Error('webgl-not-supported'));
                return;
            }

            onProgress?.(16);

            const autoQuality = resolveAutoQuality(hardware.tier, isMobile, isLowPower);
            let selectedQuality: Exclude<PremiumQuality, 'auto'> =
                quality === 'auto' ? autoQuality : quality;

            const qualityPenalty = await getWorkerQualityPenalty(
                hardware.cores,
                hardware.deviceMemoryGB,
                hardware.dpr
            );

            if (cancelled) return;

            for (let i = 0; i < qualityPenalty; i++) {
                selectedQuality = stepDownQuality(selectedQuality);
            }

            if (getNetworkPressure() && selectedQuality === 'high') {
                selectedQuality = 'medium';
            }

            if (hardware.deviceMemoryGB <= 3) {
                selectedQuality = 'low';
            }

            runtimeQualityRef.current = selectedQuality;

            const container = containerRef.current;
            if (!container) return;

            const colors = readThemeColors();
            const colorLight = new Color(colors.colorLight);
            const colorMid = new Color(colors.colorMid);
            const colorDark = new Color(colors.colorDark);
            const colorWarm = new Color(colors.colorWarm);
            const fallbackVia = new Color(colors.fallbackVia);

            onProgress?.(30);

            const scene = new Scene();
            const resolveViewportSize = () => {
                const activeContainer = containerRef.current;
                if (activeContainer) {
                    const rect = activeContainer.getBoundingClientRect();
                    if (rect.width > 0 && rect.height > 0) {
                        return { width: rect.width, height: rect.height };
                    }
                }

                const visualViewport = window.visualViewport;
                return {
                    width: visualViewport?.width ?? window.innerWidth,
                    height: visualViewport?.height ?? window.innerHeight,
                };
            };

            const initialSize = resolveViewportSize();
            const camera = new PerspectiveCamera(
                50,
                initialSize.width / Math.max(initialSize.height, 1),
                0.1,
                1000
            );
            camera.position.set(0, 0, 20);

            const initialProfile = QUALITY_PROFILES[runtimeQualityRef.current];

            const renderer = new WebGLRenderer({
                alpha: true,
                antialias: initialProfile.antialias,
                powerPreference: 'high-performance',
            });

            renderer.setSize(initialSize.width, initialSize.height);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, initialProfile.maxDpr));

            const canvas = renderer.domElement;
            canvas.style.cssText =
                'position:absolute;inset:0;width:100%;height:100%;display:block;';
            container.appendChild(canvas);
            rendererRef.current = renderer;
            cameraRef.current = camera;

            const waveDescriptors: WaveConfig[] = [
                {
                    position: [0, 0, -5],
                    rotation: [-0.2, 0, -0.15],
                    scale: [2, 2, 1],
                    colors: { light: colorLight, mid: colorMid, dark: colorDark },
                    opacity: colors.bgOpacity,
                    waveOffset: 0,
                    waveScale: 4,
                    lineThickness: 0.4,
                },
                {
                    position: [5, -3, -10],
                    rotation: [-0.3, 0.1, -0.1],
                    scale: [2.5, 2.5, 1],
                    colors: { light: colorLight, mid: colorWarm, dark: colorDark },
                    opacity: colors.bgOpacity * 0.7,
                    waveOffset: 2.5,
                    waveScale: 3.5,
                    lineThickness: 0.35,
                },
                {
                    position: [-5, 5, -15],
                    rotation: [-0.25, -0.1, 0.1],
                    scale: [3, 3, 1],
                    colors: { light: fallbackVia, mid: colorWarm, dark: colorDark },
                    opacity: colors.bgOpacity * 0.5,
                    waveOffset: 5,
                    waveScale: 3,
                    lineThickness: 0.3,
                },
            ];

            const waves = waveDescriptors.map((wave) => createWaveMesh(scene, wave));
            const ambientLight = new AmbientLight(0xffffff, 0.9);
            scene.add(ambientLight);

            const applyRuntimeProfile = (profile: RuntimeQualityProfile) => {
                runtimeQualityRef.current = profile.id;
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
                waves.forEach((wave, index) => {
                    wave.mesh.visible = index < profile.waveCount;
                });
            };

            applyRuntimeProfile(initialProfile);

            renderer.compile(scene, camera);
            onProgress?.(60);

            const startMs = performance.now();
            let frameCount = 0;
            let firstFrameRendered = false;
            let lastMs = 0;
            let avgFrameMs = 16.7;
            let sustainedSlowFrames = 0;

            const animate = () => {
                if (!isRunningRef.current) return;

                const nowMs = performance.now() - startMs;
                const elapsed = nowMs / 1000;
                const profile = QUALITY_PROFILES[runtimeQualityRef.current];
                const frameIntervalMs = 1000 / profile.targetFps;

                if (nowMs - lastMs < frameIntervalMs) {
                    rafRef.current = requestAnimationFrame(animate);
                    return;
                }

                const delta = nowMs - lastMs || frameIntervalMs;
                lastMs = nowMs;
                avgFrameMs = avgFrameMs * 0.92 + delta * 0.08;
                frameCount += 1;

                waves.forEach((wave, index) => {
                    if (
                        wave.mesh.visible &&
                        frameCount % profile.updateStride === index % profile.updateStride
                    ) {
                        wave.material.uniforms.uTime.value = elapsed;
                    }
                });

                renderer.render(scene, camera);

                if (!firstFrameRendered) {
                    firstFrameRendered = true;
                    onProgress?.(100);
                    onReady?.();
                }

                if (avgFrameMs > frameIntervalMs * 1.7) {
                    sustainedSlowFrames += 1;
                } else {
                    sustainedSlowFrames = Math.max(0, sustainedSlowFrames - 1);
                }

                if (sustainedSlowFrames > 120 && runtimeQualityRef.current !== 'low') {
                    sustainedSlowFrames = 0;
                    const downgraded = stepDownQuality(runtimeQualityRef.current);
                    applyRuntimeProfile(QUALITY_PROFILES[downgraded]);
                }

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

            const handleResize = () => {
                const activeCamera = cameraRef.current;
                if (!activeCamera) return;
                const nextSize = resolveViewportSize();
                activeCamera.aspect = nextSize.width / Math.max(nextSize.height, 1);
                activeCamera.updateProjectionMatrix();
                renderer.setSize(nextSize.width, nextSize.height);
                const profile = QUALITY_PROFILES[runtimeQualityRef.current];
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.maxDpr));
            };

            const handleVisibility = () => {
                if (document.hidden) stop();
                else start();
            };

            const handleContextLost = (event: Event) => {
                event.preventDefault();
                onFailure?.(new Error('webgl-context-lost'));
                stop();
            };

            const handleContextRestored = () => {
                onFailure?.(new Error('webgl-context-restored'));
                stop();
            };

            canvas.addEventListener('webglcontextlost', handleContextLost, false);
            canvas.addEventListener('webglcontextrestored', handleContextRestored, false);
            window.addEventListener('resize', handleResize, { passive: true });
            window.addEventListener('orientationchange', handleResize, { passive: true });
            window.visualViewport?.addEventListener('resize', handleResize, { passive: true });
            window.visualViewport?.addEventListener('scroll', handleResize, { passive: true });
            document.addEventListener('visibilitychange', handleVisibility);

            onProgress?.(80);
            start();

            const cleanup = () => {
                window.removeEventListener('resize', handleResize);
                window.removeEventListener('orientationchange', handleResize);
                window.visualViewport?.removeEventListener('resize', handleResize);
                window.visualViewport?.removeEventListener('scroll', handleResize);
                document.removeEventListener('visibilitychange', handleVisibility);
                canvas.removeEventListener('webglcontextlost', handleContextLost);
                canvas.removeEventListener('webglcontextrestored', handleContextRestored);
                stop();

                for (const { mesh, geometry, material } of waves) {
                    scene.remove(mesh);
                    geometry.dispose();
                    material.dispose();
                }

                scene.remove(ambientLight);
                ambientLight.dispose();

                renderer.dispose();

                if (canvas.parentNode === container) {
                    container.removeChild(canvas);
                }

                rendererRef.current = null;
                cameraRef.current = null;
            };

            if (cancelled) {
                cleanup();
                return;
            }

            return cleanup;
        };

        let cleanupRef: (() => void) | undefined;

        void initialize()
            .then((cleanup) => {
                cleanupRef = cleanup;
            })
            .catch((error) => {
                onFailure?.(
                    error instanceof Error ? error : new Error('premium-background-init-failed')
                );
            });

        return () => {
            cancelled = true;
            cleanupRef?.();
        };
    }, [
        hardware.cores,
        hardware.deviceMemoryGB,
        hardware.dpr,
        hardware.tier,
        isLowPower,
        isMobile,
        onFailure,
        onProgress,
        onReady,
        quality,
        shouldDisable3D,
    ]);

    if (shouldDisable3D) {
        return <PremiumBackgroundFallback />;
    }

    const baseGradient = isMobile ? PREMIUM_BASE_GRADIENT_MOBILE : PREMIUM_BASE_GRADIENT_DESKTOP;

    return (
        <div
            ref={containerRef}
            className="fixed inset-0 z-0 overflow-hidden rounded-none pointer-events-none sm:rounded-[2rem]"
            style={{
                // Keep mobile base tone warm so the premium layer does not appear
                // clipped after intro sections on tall narrow viewports.
                background: baseGradient,
            }}
        >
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
