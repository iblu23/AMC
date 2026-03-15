import { logger } from '@/lib/client-logger';
import { useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { useAdaptive3DQuality, AdaptiveScenePerformance } from './adaptiveQuality';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';

// ─── Shader code ───

const vertexShader = /* glsl */ `
  uniform float uTime;

  attribute vec2 aAnimation;
  attribute vec3 aStartPosition;
  attribute vec3 aControl0;
  attribute vec3 aControl1;
  attribute vec3 aEndPosition;

  varying vec2 vUv;

  // Cubic bezier
  vec3 cubicBezier(vec3 p0, vec3 c0, vec3 c1, vec3 p1, float t) {
    float tn = 1.0 - t;
    return tn * tn * tn * p0 + 3.0 * tn * tn * t * c0 + 3.0 * tn * t * t * c1 + t * t * t * p1;
  }

  // Ease in-out cubic
  float easeInOutCubic(float t, float b, float c, float d) {
    float ts = t / (d * 0.5);
    if (ts < 1.0) return c * 0.5 * ts * ts * ts + b;
    ts -= 2.0;
    return c * 0.5 * (ts * ts * ts + 2.0) + b;
  }

  void main() {
    vUv = uv;

    float tDelay = aAnimation.x;
    float tDuration = aAnimation.y;
    float tTime = clamp(uTime - tDelay, 0.0, tDuration);
    float tProgress = easeInOutCubic(tTime, 0.0, 1.0, tDuration);

    vec3 transformed = position;
    // Phase: 'out' → fragments fly away as progress increases
    transformed *= 1.0 - tProgress;
    transformed += cubicBezier(aStartPosition, aControl0, aControl1, aEndPosition, tProgress);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  varying vec2 vUv;

  void main() {
    gl_FragColor = texture2D(uTexture, vUv);
  }
`;

const vertexShaderIn = /* glsl */ `
  uniform float uTime;

  attribute vec2 aAnimation;
  attribute vec3 aStartPosition;
  attribute vec3 aControl0;
  attribute vec3 aControl1;
  attribute vec3 aEndPosition;

  varying vec2 vUv;

  vec3 cubicBezier(vec3 p0, vec3 c0, vec3 c1, vec3 p1, float t) {
    float tn = 1.0 - t;
    return tn * tn * tn * p0 + 3.0 * tn * tn * t * c0 + 3.0 * tn * t * t * c1 + t * t * t * p1;
  }

  float easeInOutCubic(float t, float b, float c, float d) {
    float ts = t / (d * 0.5);
    if (ts < 1.0) return c * 0.5 * ts * ts * ts + b;
    ts -= 2.0;
    return c * 0.5 * (ts * ts * ts + 2.0) + b;
  }

  void main() {
    vUv = uv;

    float tDelay = aAnimation.x;
    float tDuration = aAnimation.y;
    float tTime = clamp(uTime - tDelay, 0.0, tDuration);
    float tProgress = easeInOutCubic(tTime, 0.0, 1.0, tDuration);

    vec3 transformed = position;
    // Phase: 'in' → fragments assemble as progress increases
    transformed *= tProgress;
    transformed += cubicBezier(aStartPosition, aControl0, aControl1, aEndPosition, tProgress);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
  }
`;

// ─── Geometry builder ───

interface SlideGeometryData {
    positions: Float32Array;
    uvs: Float32Array;
    indices: Uint32Array;
    aAnimation: Float32Array;
    aStartPosition: Float32Array;
    aControl0: Float32Array;
    aControl1: Float32Array;
    aEndPosition: Float32Array;
    totalDuration: number;
}

function buildSlideGeometry(
    width: number,
    height: number,
    segW: number,
    segH: number,
    phase: 'in' | 'out',
    isMobile: boolean = false
): SlideGeometryData {
    // Reduce segments on mobile for better performance
    if (isMobile) {
        segW = Math.max(Math.floor(segW * 0.4), 8);
        segH = Math.max(Math.floor(segH * 0.4), 6);
    }
    // Create a subdivided plane, then separate each triangle face
    const plane = new THREE.PlaneGeometry(width, height, segW, segH);
    const posAttr = plane.getAttribute('position');
    const uvAttr = plane.getAttribute('uv');
    const indexArr = plane.getIndex()!.array;

    const faceCount = indexArr.length / 3;

    // Each face = 3 vertices, all unique (separated faces)
    const vertCount = faceCount * 3;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = new Uint32Array(vertCount);
    const aAnimation = new Float32Array(vertCount * 2);
    const aStartPosition = new Float32Array(vertCount * 3);
    const aControl0 = new Float32Array(vertCount * 3);
    const aControl1 = new Float32Array(vertCount * 3);
    const aEndPosition = new Float32Array(vertCount * 3);

    const minDuration = 0.8;
    const maxDuration = 1.2;
    const maxDelayX = 0.9;
    const maxDelayY = 0.125;
    const stretch = 0.11;
    const totalDuration = maxDuration + maxDelayX + maxDelayY + stretch;

    const randFloat = (min: number, max: number) => min + Math.random() * (max - min);
    const randSpread = (range: number) => (Math.random() - 0.5) * range;

    for (let f = 0; f < faceCount; f++) {
        const ia = indexArr[f * 3];
        const ib = indexArr[f * 3 + 1];
        const ic = indexArr[f * 3 + 2];

        // Get original positions
        const ax = posAttr.getX(ia),
            ay = posAttr.getY(ia),
            az = posAttr.getZ(ia);
        const bx = posAttr.getX(ib),
            by = posAttr.getY(ib),
            bz = posAttr.getZ(ib);
        const cx = posAttr.getX(ic),
            cy = posAttr.getY(ic),
            cz = posAttr.getZ(ic);

        // Centroid
        const centX = (ax + bx + cx) / 3;
        const centY = (ay + by + cy) / 3;
        const centZ = (az + bz + cz) / 3;

        // Store positions relative to centroid
        const base = f * 3;
        positions[base * 3] = ax - centX;
        positions[base * 3 + 1] = ay - centY;
        positions[base * 3 + 2] = az - centZ;
        positions[(base + 1) * 3] = bx - centX;
        positions[(base + 1) * 3 + 1] = by - centY;
        positions[(base + 1) * 3 + 2] = bz - centZ;
        positions[(base + 2) * 3] = cx - centX;
        positions[(base + 2) * 3 + 1] = cy - centY;
        positions[(base + 2) * 3 + 2] = cz - centZ;

        // UVs
        uvs[base * 2] = uvAttr.getX(ia);
        uvs[base * 2 + 1] = uvAttr.getY(ia);
        uvs[(base + 1) * 2] = uvAttr.getX(ib);
        uvs[(base + 1) * 2 + 1] = uvAttr.getY(ib);
        uvs[(base + 2) * 2] = uvAttr.getX(ic);
        uvs[(base + 2) * 2 + 1] = uvAttr.getY(ic);

        // Indices
        indices[base] = base;
        indices[base + 1] = base + 1;
        indices[base + 2] = base + 2;

        // Animation timing
        const duration = randFloat(minDuration, maxDuration);
        const delayX = ((centX + width * 0.5) / width) * maxDelayX;
        const delayY =
            phase === 'in'
                ? (Math.abs(centY) / (height * 0.5)) * maxDelayY
                : (1 - Math.abs(centY) / (height * 0.5)) * maxDelayY;

        // Control points
        const signY = centY >= 0 ? 1 : -1;
        const c0x = randFloat(0.1, 0.3) * 50;
        const c0y = signY * randFloat(0.1, 0.3) * 70;
        const c0z = randSpread(20);
        const c1x = randFloat(0.3, 0.6) * 50;
        const c1y = -signY * randFloat(0.3, 0.6) * 70;
        const c1z = randSpread(20);

        const startX = centX,
            startY = centY,
            startZ = centZ;
        const endX = centX,
            endY = centY,
            endZ = centZ;

        let ctrl0x: number, ctrl0y: number, ctrl0z: number;
        let ctrl1x: number, ctrl1y: number, ctrl1z: number;

        if (phase === 'in') {
            ctrl0x = centX - c0x;
            ctrl0y = centY - c0y;
            ctrl0z = centZ - c0z;
            ctrl1x = centX - c1x;
            ctrl1y = centY - c1y;
            ctrl1z = centZ - c1z;
        } else {
            ctrl0x = centX + c0x;
            ctrl0y = centY + c0y;
            ctrl0z = centZ + c0z;
            ctrl1x = centX + c1x;
            ctrl1y = centY + c1y;
            ctrl1z = centZ + c1z;
        }

        for (let v = 0; v < 3; v++) {
            const vi = base + v;
            aAnimation[vi * 2] = delayX + delayY + Math.random() * stretch * duration;
            aAnimation[vi * 2 + 1] = duration;

            aStartPosition[vi * 3] = startX;
            aStartPosition[vi * 3 + 1] = startY;
            aStartPosition[vi * 3 + 2] = startZ;

            aControl0[vi * 3] = ctrl0x;
            aControl0[vi * 3 + 1] = ctrl0y;
            aControl0[vi * 3 + 2] = ctrl0z;

            aControl1[vi * 3] = ctrl1x;
            aControl1[vi * 3 + 1] = ctrl1y;
            aControl1[vi * 3 + 2] = ctrl1z;

            aEndPosition[vi * 3] = endX;
            aEndPosition[vi * 3 + 1] = endY;
            aEndPosition[vi * 3 + 2] = endZ;
        }
    }

    plane.dispose();

    return {
        positions,
        uvs,
        indices,
        aAnimation,
        aStartPosition,
        aControl0,
        aControl1,
        aEndPosition,
        totalDuration,
    };
}

// ─── Slide mesh component ───

interface SlideMeshProps {
    imageUrl: string;
    phase: 'in' | 'out';
    width: number;
    height: number;
    progressRef: React.MutableRefObject<number>;
}

function SlideMesh({ imageUrl, phase, width, height, progressRef }: SlideMeshProps) {
    const meshRef = useRef<THREE.Mesh>(null);
    const materialRef = useRef<THREE.ShaderMaterial>(null);
    const textureRef = useRef<THREE.Texture | null>(null);
    const prevGeometryRef = useRef<THREE.BufferGeometry | null>(null);
    const { isMobile } = usePerformanceMode();

    const geoData = useMemo(
        () =>
            buildSlideGeometry(
                width,
                height,
                Math.floor(width * 0.4),
                Math.floor(height * 0.4),
                phase,
                isMobile
            ),
        [width, height, phase, isMobile]
    );

    useEffect(() => {
        const textureLoader = new THREE.TextureLoader();
        textureLoader.load(
            imageUrl,
            (tex) => {
                tex.minFilter = THREE.LinearFilter;
                tex.magFilter = THREE.LinearFilter;
                textureRef.current = tex;
                if (materialRef.current) {
                    materialRef.current.uniforms.uTexture.value = tex;
                    materialRef.current.needsUpdate = true;
                }
            },
            undefined,
            (error) => {
                logger.error('Failed to load texture:', { error: error });
            }
        );

        return () => {
            if (textureRef.current) {
                textureRef.current.dispose();
                textureRef.current = null;
            }
        };
    }, [imageUrl]);

    const geometry = useMemo(() => {
        if (prevGeometryRef.current) {
            prevGeometryRef.current.dispose();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(geoData.positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(geoData.uvs, 2));
        geo.setIndex(new THREE.BufferAttribute(geoData.indices, 1));
        geo.setAttribute('aAnimation', new THREE.BufferAttribute(geoData.aAnimation, 2));
        geo.setAttribute('aStartPosition', new THREE.BufferAttribute(geoData.aStartPosition, 3));
        geo.setAttribute('aControl0', new THREE.BufferAttribute(geoData.aControl0, 3));
        geo.setAttribute('aControl1', new THREE.BufferAttribute(geoData.aControl1, 3));
        geo.setAttribute('aEndPosition', new THREE.BufferAttribute(geoData.aEndPosition, 3));
        prevGeometryRef.current = geo;
        return geo;
    }, [geoData]);

    useEffect(() => {
        return () => {
            if (prevGeometryRef.current) {
                prevGeometryRef.current.dispose();
            }
            if (materialRef.current) {
                materialRef.current.dispose();
            }
        };
    }, []);

    useFrame(() => {
        if (materialRef.current) {
            materialRef.current.uniforms.uTime.value = progressRef.current * geoData.totalDuration;
        }
    });

    return (
        <mesh ref={meshRef} geometry={geometry} frustumCulled={true}>
            <shaderMaterial
                ref={materialRef}
                vertexShader={phase === 'out' ? vertexShader : vertexShaderIn}
                fragmentShader={fragmentShader}
                uniforms={{
                    uTime: { value: 0 },
                    uTexture: { value: textureRef.current },
                }}
                side={THREE.DoubleSide}
                transparent
            />
        </mesh>
    );
}

// ─── Camera setup ───

function CameraSetup({ width, height }: { width: number; height: number }) {
    const { camera } = useThree();

    useEffect(() => {
        if (camera instanceof THREE.PerspectiveCamera) {
            // Position camera so the plane fills the viewport
            const fov = camera.fov * (Math.PI / 180);
            const dist = Math.max(
                height / 2 / Math.tan(fov / 2),
                width / 2 / Math.tan(fov / 2) / camera.aspect
            );
            camera.position.set(0, 0, dist * 1.05);
            camera.lookAt(0, 0, 0);
            camera.updateProjectionMatrix();
        }
    }, [camera, width, height]);

    return null;
}

// ─── Main exported component ───

interface SlideTransitionProps {
    imageUrl1: string;
    imageUrl2: string;
    progressRef: React.MutableRefObject<number>;
    className?: string;
}

export default function SlideTransition({
    imageUrl1,
    imageUrl2,
    progressRef,
    className,
}: SlideTransitionProps) {
    const { isMobile, shouldReduceAnimations } = usePerformanceMode();
    const { webglSupported, profile, degradeQuality } = useAdaptive3DQuality();

    // Aspect ratio: use a fixed internal coordinate system (4:3 at base)
    const planeW = 120;
    const planeH = 90;

    if (!webglSupported) {
        return (
            <div className={className}>
                <PremiumBackgroundFallback fixed={false} className="w-full h-full rounded-2xl" />
            </div>
        );
    }

    return (
        <div className={className}>
            <Canvas
                gl={{
                    antialias: profile.antialias && !isMobile,
                    alpha: true,
                    powerPreference: 'high-performance',
                    stencil: false,
                    depth: true,
                }}
                camera={{ fov: 80, near: 1, far: 10000 }}
                style={{ width: '100%', height: '100%' }}
                dpr={profile.dpr}
                shadows={profile.shadows && !isMobile}
                frameloop={shouldReduceAnimations ? 'demand' : 'always'}
            >
                <AdaptiveScenePerformance
                    dprRange={profile.dpr}
                    onSustainedDecline={degradeQuality}
                />
                <CameraSetup width={planeW} height={planeH} />
                <SlideMesh
                    imageUrl={imageUrl1}
                    phase="out"
                    width={planeW}
                    height={planeH}
                    progressRef={progressRef}
                />
                <SlideMesh
                    imageUrl={imageUrl2}
                    phase="in"
                    width={planeW}
                    height={planeH}
                    progressRef={progressRef}
                />
            </Canvas>
        </div>
    );
}
