/* eslint-disable react/no-unknown-property */
import React, { useRef, useMemo, Suspense, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { ErrorBoundary } from '../ErrorBoundary';

// Memoize shaders outside component for better performance
const vertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vNormal;
  uniform float uTime;
  
  // Optimized noise function for displacement
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy) );
    vec3 x0 =   v - i + dot(i, C.xxx) ;
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min( g.xyz, l.zxy );
    vec3 i2 = max( g.xyz, l.zxy );
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute( permute( permute(
               i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
             + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
             + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
    float n_ = 0.142857142857;
    vec3  ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_ );
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4( x.xy, y.xy );
    vec4 b1 = vec4( x.zw, y.zw );
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
    vec3 p0 = vec3(a0.xy,h.x);
    vec3 p1 = vec3(a0.zw,h.y);
    vec3 p2 = vec3(a1.xy,h.z);
    vec3 p3 = vec3(a1.zw,h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1),
                                  dot(p2,x2), dot(p3,x3) ) );
  }

  void main() {
    vUv = uv;
    vNormal = normal;
    
    // Create organic wave displacement
    float noise = snoise(vec3(position.x * 0.2, position.y * 0.2, uTime * 0.1));
    float noise2 = snoise(vec3(position.x * 0.5, position.y * 0.5, uTime * 0.15)) * 0.5;
    
    vec3 newPosition = position + normal * (noise + noise2) * 1.5;
    vPosition = newPosition;
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vNormal;
  uniform float uTime;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uMouse;
  uniform float uOpacity;

  void main() {
    // Normal calculation for lighting
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0) - vPosition);
    
    // Rim lighting
    float rim = 1.0 - max(dot(viewDir, normal), 0.0);
    rim = pow(rim, 3.0);
    
    // Mouse influence
    float dist = distance(vUv, uMouse.xy);
    float mouseGlow = 1.0 - smoothstep(0.0, 0.5, dist);
    
    // Multi-color gradient
    vec3 color = mix(uColor1, uColor2, vPosition.z * 0.5 + 0.5);
    color += rim * 0.5 * uColor2; // Rim highlight
    color += mouseGlow * 0.1 * vec3(1.0, 0.9, 1.0); // Mouse glow
    
    gl_FragColor = vec4(color, uOpacity + rim * 0.1);
  }
`;

const FluidSurface = React.memo(({ color1, color2, opacity, speed, position, rotation, scale }) => {
    const meshRef = useRef();
    const { mouse } = useThree();

    // Detect mobile for reduced geometry
    const isMobile = useMemo(() => {
        return typeof window !== 'undefined' && window.innerWidth < 768;
    }, []);

    // Reduce geometry complexity on mobile devices
    const geometryArgs = useMemo(() => {
        return isMobile ? [30, 30, 64, 64] : [30, 30, 128, 128];
    }, [isMobile]);

    const uniforms = useMemo(
        () => ({
            uTime: { value: 0 },
            uColor1: { value: new THREE.Color(color1) },
            uColor2: { value: new THREE.Color(color2) },
            uMouse: { value: new THREE.Vector3(0, 0, 0) },
            uOpacity: { value: opacity },
        }),
        [color1, color2, opacity]
    );

    // Optimize frame updates - throttle updates and skip mouse tracking on mobile
    useFrame((state) => {
        if (!meshRef.current) return;

        const { clock } = state;
        const time = clock.getElapsedTime();

        // Update time uniform
        meshRef.current.material.uniforms.uTime.value = time * speed;

        // Update mouse position only on desktop and throttle updates
        if (!isMobile && Math.floor(time * 30) % 2 === 0) {
            meshRef.current.material.uniforms.uMouse.value.set(
                mouse.x * 0.5 + 0.5,
                mouse.y * 0.5 + 0.5,
                0
            );
        }
    });

    return (
        <mesh ref={meshRef} position={position} rotation={rotation} scale={scale}>
            <planeGeometry args={geometryArgs} />
            <shaderMaterial
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
});

FluidSurface.displayName = 'FluidSurface';

export const PremiumBackground = () => {
    const [mounted, setMounted] = useState(false);
    const [hasError, setHasError] = React.useState(false);
    const [isSupported, setIsSupported] = React.useState(true);
    const [isMobile, setIsMobile] = React.useState(false);
    const [canvasKey, setCanvasKey] = React.useState(0);

    useEffect(() => {
        setMounted(true);
    }, []);

    React.useEffect(() => {
        let mounted = true;

        try {
            // Check for mobile device
            const checkMobile = () => {
                if (mounted) {
                    setIsMobile(window.innerWidth < 768);
                }
            };
            checkMobile();
            window.addEventListener('resize', checkMobile);

            // Check for WebGL support with detailed logging
            const testCanvas = document.createElement('canvas');
            const gl =
                testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
            const gl2 = testCanvas.getContext('webgl2');

            console.log('PremiumBackground: WebGL Detection', {
                webgl1: !!gl,
                webgl2: !!gl2,
                userAgent: navigator.userAgent,
                isMobile: window.innerWidth < 768,
                canvasKey,
            });

            if (!gl) {
                console.warn('PremiumBackground: WebGL not supported, using fallback');
                if (mounted) setIsSupported(false);
                // Clean up test canvas
                testCanvas.width = 0;
                testCanvas.height = 0;
                return () => window.removeEventListener('resize', checkMobile);
            }

            // Log WebGL capabilities
            console.log('PremiumBackground: WebGL Capabilities', {
                vendor: gl.getParameter(gl.VENDOR),
                renderer: gl.getParameter(gl.RENDERER),
                version: gl.getParameter(gl.VERSION),
                shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
                maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
                maxVertexAttribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
            });

            // Check for required extensions (optional, won't block rendering)
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (!debugInfo) {
                console.log(
                    'PremiumBackground: WEBGL_debug_renderer_info not available (non-critical)'
                );
            }

            // Clean up test canvas
            testCanvas.width = 0;
            testCanvas.height = 0;

            console.log('PremiumBackground: Initialization successful');

            return () => {
                mounted = false;
                window.removeEventListener('resize', checkMobile);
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
        // Always log errors to help debug production issues
        console.error('3D background failed to load, using fallback:', error);
    }, []);

    // Memoize Canvas configuration for performance
    const canvasConfig = React.useMemo(() => {
        const config = {
            dpr: isMobile ? [1, 1.5] : [1, 2],
            gl: {
                antialias: !isMobile,
                alpha: true,
                powerPreference: 'default',
                stencil: false,
                depth: true,
                preserveDrawingBuffer: false,
                failIfMajorPerformanceCaveat: false, // Don't fail on slower devices
            },
            frameloop: 'always',
            performance: { min: 0.5 },
            onCreated: ({ gl, scene }) => {
                try {
                    // gl is the WebGLRenderer, get the actual WebGL context
                    const context = gl.getContext();
                    console.log('PremiumBackground: Canvas created successfully', {
                        renderer: context.getParameter(context.RENDERER),
                        vendor: context.getParameter(context.VENDOR),
                        version: context.getParameter(context.VERSION),
                        isMobile,
                        canvasKey,
                    });
                } catch (error) {
                    console.error('PremiumBackground: Error in onCreated:', error);
                    // Force re-render with new canvas
                    setCanvasKey((prev) => prev + 1);
                }
            },
            onError: (error) => {
                console.error('PremiumBackground: Canvas error:', error);
                setHasError(true);
            },
        };

        console.log('PremiumBackground: Canvas config', { isMobile, config, canvasKey });
        return config;
    }, [isMobile, canvasKey]);

    if (!mounted) return null;

    if (hasError || !isSupported) {
        console.log('PremiumBackground: Using fallback gradient', { hasError, isSupported });
        return (
            <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#d2c3dd] via-[#e2d5ec] to-[#ffffff] overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#b395ca_0%,transparent_50%)] opacity-30"></div>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40"></div>
                <div
                    className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                    }}
                ></div>
            </div>
        );
    }

    console.log('PremiumBackground: Rendering 3D Canvas', { isMobile });

    return (
        <div className="fixed inset-0 -z-10 bg-[#d2c3dd] overflow-hidden">
            <ErrorBoundary fallback={null}>
                <Canvas key={`premium-bg-${canvasKey}`} {...canvasConfig} onError={handleError}>
                    <PerspectiveCamera makeDefault={true} position={[0, 0, 10]} fov={45} />

                    <Suspense fallback={<div style={{ display: 'none' }} />}>
                        {/* Layered organic waves */}
                        <FluidSurface
                            color1="#b395ca"
                            color2="#ffffff"
                            opacity={0.3}
                            speed={0.6}
                            position={[0, 0, -5]}
                            rotation={[-Math.PI / 4, 0, 0]}
                            scale={[1.5, 1.5, 1]}
                        />
                        <FluidSurface
                            color1="#d2c3dd"
                            color2="#e2d5ec"
                            opacity={0.25}
                            speed={0.3}
                            position={[2, 2, -10]}
                            rotation={[-Math.PI / 3, 0.2, 0]}
                            scale={[2, 2, 1]}
                        />
                        <FluidSurface
                            color1="#ffffff"
                            color2="#b395ca"
                            opacity={0.2}
                            speed={0.45}
                            position={[-2, -3, -15]}
                            rotation={[-Math.PI / 2.5, -0.1, 0.1]}
                            scale={[2.5, 2.5, 1]}
                        />

                        <Environment files="/hdri/city.hdr" background={false} />
                    </Suspense>

                    <ambientLight intensity={0.7} />
                    <pointLight position={[10, 10, 10]} intensity={0.8} color="#ffffff" />
                    <pointLight position={[-10, -10, -5]} intensity={0.4} color="#e2d5ec" />
                </Canvas>
            </ErrorBoundary>

            {/* Subtle overlays for depth and content readability */}
            <div className="absolute inset-0 bg-gradient-to-tr from-[#d2c3dd] via-transparent to-[#ffffff]/40 pointer-events-none"></div>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,#d2c3dd_100%)] opacity-40 pointer-events-none"></div>

            {/* Texture Layer - Subtle Noise */}
            <div
                className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay"
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                }}
            ></div>
        </div>
    );
};

export default PremiumBackground;
