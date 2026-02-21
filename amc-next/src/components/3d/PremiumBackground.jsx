/** NEXT.JS PREP: [Status: NEEDS_FIX] — dynamic({ ssr: false }) required
 * Three.js + @react-three/fiber + Canvas — crashes on SSR (no WebGL context).
 * ACTION: In Next.js layout, import with: dynamic(() => import('./3d/PremiumBackground'), { ssr: false })
 * Also add 'use client' directive to this file.
 */
import React, { useRef, useMemo, Suspense, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ErrorBoundary } from '../ErrorBoundary';
import { usePerformanceMode } from '../../hooks/useReducedMotion';

// Vertex shader for flowing wave lines
const waveVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;

  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Fragment shader creating flowing contour wave lines
const waveFragmentShader = `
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

  // Smooth noise function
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

    // Create flowing wave pattern with multiple layers
    float time = uTime * 0.15;

    // Create curved wave distortion
    float distortX = snoise(vec2(uv.y * 2.0 + uWaveOffset, time * 0.3)) * 0.3;
    float distortY = snoise(vec2(uv.x * 1.5 + uWaveOffset * 2.0, time * 0.4)) * 0.2;

    // Map UV to create flowing diagonal wave pattern
    vec2 waveUv = uv;
    waveUv.x += distortX + uv.y * 0.5;
    waveUv.y += distortY;

    // Create multiple wave layers
    float wave1 = sin(waveUv.x * uWaveScale + waveUv.y * 3.0 + time * 0.5 + uWaveOffset) * 0.5 + 0.5;
    float wave2 = sin(waveUv.x * uWaveScale * 0.7 + waveUv.y * 2.5 - time * 0.3 + uWaveOffset * 1.5) * 0.5 + 0.5;
    float wave3 = sin(waveUv.x * uWaveScale * 1.3 + waveUv.y * 3.5 + time * 0.4 + uWaveOffset * 0.7) * 0.5 + 0.5;

    // Create contour line effect from waves
    float lineFreq = 12.0;
    float line1 = abs(fract(wave1 * lineFreq) - 0.5) * 2.0;
    float line2 = abs(fract(wave2 * lineFreq * 0.8) - 0.5) * 2.0;
    float line3 = abs(fract(wave3 * lineFreq * 0.6) - 0.5) * 2.0;

    // Smooth line thickness
    float thickness = uLineThickness;
    line1 = smoothstep(0.0, thickness, line1);
    line2 = smoothstep(0.0, thickness * 0.8, line2);
    line3 = smoothstep(0.0, thickness * 0.6, line3);

    // Combine waves for color gradient zones
    float combinedWave = (wave1 + wave2 + wave3) / 3.0;

    // Color based on wave position (inverted - light base, dark accents)
    vec3 color = uColorLight; // Start with light (white/cream)

    // Add mid-tones in wave valleys
    color = mix(color, uColorMid, (1.0 - combinedWave) * 0.6);

    // Add dark accents in the deepest parts
    color = mix(color, uColorDark, pow(1.0 - combinedWave, 3.0) * 0.4);

    // Apply line overlay (subtle dark lines)
    float lineOverlay = (line1 * 0.3 + line2 * 0.25 + line3 * 0.2);
    color = mix(color, uColorDark, (1.0 - lineOverlay) * 0.15);

    // Add subtle highlight on wave peaks
    float highlight = pow(combinedWave, 2.0) * 0.3;
    color = mix(color, uColorLight, highlight);

    // Edge fade for smooth blending
    float edgeFade = smoothstep(0.0, 0.15, uv.x) * smoothstep(1.0, 0.85, uv.x);
    edgeFade *= smoothstep(0.0, 0.15, uv.y) * smoothstep(1.0, 0.85, uv.y);

    gl_FragColor = vec4(color, uOpacity * edgeFade);
  }
`;

const FlowingWaves = React.memo(
    ({
        colorLight,
        colorMid,
        colorDark,
        opacity,
        waveOffset,
        waveScale,
        lineThickness,
        position,
        rotation,
        scale,
    }) => {
        const meshRef = useRef();
        const { isMobile } = usePerformanceMode();

        const uniforms = useMemo(
            () => ({
                uTime: { value: 0 },
                uOpacity: { value: opacity },
                uColorLight: { value: new THREE.Color(colorLight) },
                uColorMid: { value: new THREE.Color(colorMid) },
                uColorDark: { value: new THREE.Color(colorDark) },
                uWaveOffset: { value: waveOffset },
                uWaveScale: { value: waveScale },
                uLineThickness: { value: lineThickness },
            }),
            [colorLight, colorMid, colorDark, opacity, waveOffset, waveScale, lineThickness]
        );

        useFrame((state) => {
            if (!meshRef.current) return;
            const { clock } = state;
            // Slower, smoother animation
            meshRef.current.material.uniforms.uTime.value = clock.getElapsedTime();
        });

        return (
            <mesh ref={meshRef} position={position} rotation={rotation} scale={scale}>
                <planeGeometry args={[40, 40, 1, 1]} />
                <shaderMaterial
                    vertexShader={waveVertexShader}
                    fragmentShader={waveFragmentShader}
                    uniforms={uniforms}
                    transparent
                    depthWrite={false}
                    side={THREE.DoubleSide}
                />
            </mesh>
        );
    }
);

FlowingWaves.displayName = 'FlowingWaves';

export const PremiumBackground = () => {
    const [mounted, setMounted] = useState(false);
    const [hasError, setHasError] = React.useState(false);
    const [isSupported, setIsSupported] = React.useState(true);
    const { isMobile } = usePerformanceMode();
    const [canvasKey, _setCanvasKey] = useState(0);

    useEffect(() => {
        setMounted(true);
    }, []);

    React.useEffect(() => {
        let mounted = true;

        try {
            // Check for WebGL support
            const testCanvas = document.createElement('canvas');
            // Try WebGL 2 first, then WebGL 1
            const gl =
                testCanvas.getContext('webgl2') ||
                testCanvas.getContext('webgl') ||
                testCanvas.getContext('experimental-webgl');

            if (!gl) {
                console.warn('PremiumBackground: WebGL not supported, using fallback');
                if (mounted) setIsSupported(false);
                testCanvas.width = 0;
                testCanvas.height = 0;
                return () => {
                    mounted = false;
                };
            }

            // Test if we can actually create shaders (some browsers have basic gl but fail on shaders)
            // Skip this for brevity unless we really suspect shader failure

            // Clean up test canvas
            testCanvas.width = 0;
            testCanvas.height = 0;

            return () => {
                mounted = false;
            };
        } catch (error) {
            console.error('PremiumBackground: Error during initialization:', error);
            if (mounted) {
                setHasError(true);
                setIsSupported(false);
            }
        }
    }, [canvasKey]);

    const handleError = React.useCallback((error) => {
        setHasError(true);
        console.error('3D background failed to load, using fallback:', error);
    }, []);

    if (!mounted) return null;

    // Read 3D background colors from theme CSS variables (set by ThemeConfigContext)
    const root = getComputedStyle(document.documentElement);
    const colorLight = root.getPropertyValue('--premium-bg-light').trim() || '#ffffff';
    const colorMid = root.getPropertyValue('--premium-bg-mid').trim() || '#e0d5cc';
    const colorDark = root.getPropertyValue('--premium-bg-dark').trim() || '#a08a78';
    const colorWarm = root.getPropertyValue('--premium-bg-warm').trim() || '#B29B89';
    const bgOpacity = parseFloat(root.getPropertyValue('--premium-bg-opacity').trim()) || 0.7;
    const fallbackFrom = root.getPropertyValue('--premium-bg-fallback-from').trim() || '#d5c8bc';
    const fallbackVia = root.getPropertyValue('--premium-bg-fallback-via').trim() || '#e0d5cc';
    const fallbackTo = root.getPropertyValue('--premium-bg-fallback-to').trim() || '#ffffff';

    // Debug logging
    if (process.env.NODE_ENV === "development") {
        console.log('PremiumBackground CSS Variables:', {
            colorLight,
            colorMid,
            colorDark,
            colorWarm,
            bgOpacity,
            fallbackFrom,
            fallbackVia,
            fallbackTo,
            hasError,
            isSupported,
            mounted,
        });
    }

    if (hasError || !isSupported) {
        // CSS Fallback with flowing wave pattern using CSS
        return (
            <div
                className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
                style={{
                    background: `linear-gradient(135deg, ${fallbackTo} 0%, ${fallbackVia} 40%, ${fallbackFrom} 70%, ${fallbackVia} 85%, ${fallbackTo} 100%)`,
                }}
            >
                {/* Animated wave layers using CSS */}
                <div
                    className="absolute inset-0 opacity-40"
                    style={{
                        background: `
                            repeating-linear-gradient(
                                -30deg,
                                transparent,
                                transparent 40px,
                                rgba(155, 123, 176, 0.1) 40px,
                                rgba(155, 123, 176, 0.1) 42px
                            )
                        `,
                        animation: 'waveFlow 20s linear infinite',
                    }}
                />
                <div
                    className="absolute inset-0 opacity-30"
                    style={{
                        background: `
                            repeating-linear-gradient(
                                -45deg,
                                transparent,
                                transparent 60px,
                                rgba(200, 180, 220, 0.15) 60px,
                                rgba(200, 180, 220, 0.15) 62px
                            )
                        `,
                        animation: 'waveFlow 25s linear infinite reverse',
                    }}
                />
                <div
                    className="absolute inset-0 opacity-20"
                    style={{
                        background: `
                            repeating-linear-gradient(
                                -20deg,
                                transparent,
                                transparent 80px,
                                rgba(232, 223, 240, 0.2) 80px,
                                rgba(232, 223, 240, 0.2) 84px
                            )
                        `,
                        animation: 'waveFlow 30s linear infinite',
                    }}
                />
                {/* Radial gradient overlays */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(232,223,240,0.6)_0%,transparent_50%)]" />
                <style>{`
                    @keyframes waveFlow {
                        0% { transform: translateX(0) translateY(0); }
                        100% { transform: translateX(100px) translateY(50px); }
                    }
                `}</style>
            </div>
        );
    }

    return (
        <div
            className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
            style={{
                background: `linear-gradient(135deg, ${fallbackTo} 0%, ${fallbackVia} 30%, ${fallbackFrom} 55%, ${fallbackVia} 80%, ${fallbackTo} 100%)`,
            }}
        >
            <Canvas
                key={`premium-bg-${canvasKey}`}
                camera={{ position: [0, 0, 20], fov: 50 }}
                dpr={isMobile ? [1, 1.25] : [1, 2]}
                gl={{
                    alpha: true,
                    antialias: !isMobile,
                    powerPreference: 'high-performance',
                    failIfMajorPerformanceCaveat: false,
                    preserveDrawingBuffer: false,
                }}
                onCreated={({ gl }) => {
                    if (process.env.NODE_ENV === "development") {
                        console.log('3D Canvas initialized:', gl.info.render);
                    }
                }}
                onError={handleError}
                style={{ background: 'transparent' }}
            >
                <ErrorBoundary fallback={null}>
                    <Suspense fallback={null}>
                        {/* Multiple flowing wave layers with different offsets and scales */}

                        {/* Main wave layer - center */}
                        <FlowingWaves
                            colorLight={colorLight}
                            colorMid={colorMid}
                            colorDark={colorDark}
                            opacity={bgOpacity}
                            waveOffset={0}
                            waveScale={4.0}
                            lineThickness={0.4}
                            position={[0, 0, -5]}
                            rotation={[-0.2, 0, -0.15]}
                            scale={[2, 2, 1]}
                        />

                        {/* Secondary wave layer - warm tones */}
                        <FlowingWaves
                            colorLight={colorLight}
                            colorMid={colorWarm}
                            colorDark={colorDark}
                            opacity={bgOpacity * 0.7}
                            waveOffset={2.5}
                            waveScale={3.5}
                            lineThickness={0.35}
                            position={[5, -3, -10]}
                            rotation={[-0.3, 0.1, -0.1]}
                            scale={[2.5, 2.5, 1]}
                        />

                        {/* Tertiary wave layer - warm background */}
                        <FlowingWaves
                            colorLight={fallbackVia}
                            colorMid={colorWarm}
                            colorDark={colorDark}
                            opacity={bgOpacity * 0.5}
                            waveOffset={5.0}
                            waveScale={3.0}
                            lineThickness={0.3}
                            position={[-5, 5, -15]}
                            rotation={[-0.25, -0.1, 0.1]}
                            scale={[3, 3, 1]}
                        />
                    </Suspense>
                </ErrorBoundary>
                <ambientLight intensity={0.9} />
            </Canvas>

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
