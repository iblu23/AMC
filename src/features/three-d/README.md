# Three.js Feature Boundary

All runtime Three.js and React Three Fiber code lives in this feature module. Shared app components should import only lightweight types or fallback UI unless they are dynamically loading one of these client-only entry points.

## Entry Points

```tsx
const CennikIntroScene = dynamic(
    () => import('@/features/three-d/components/CennikIntroScene'),
    { ssr: false, loading: () => null }
);
```

```tsx
const mod = await import('@/features/three-d/components/PremiumBackground');
setPremiumBackground3D(() => mod.PremiumBackground);
```

## Import Rules

Use named Three.js imports only:

```ts
import { Color, Mesh, PlaneGeometry, ShaderMaterial, WebGLRenderer } from 'three';
```

Avoid wildcard imports and heavy helper packages:

```ts
import * as THREE from 'three';
import { Environment, Float, OrbitControls } from '@react-three/drei';
```

## Heavy Helper Alternatives

- Use R3F intrinsic cameras and lights instead of `@react-three/drei` camera/environment helpers.
- Keep controls out of the base scene. If an interactive 3D route needs controls later, add a separate dynamically loaded controls module for that route.
- Prefer small `useFrame` transforms over `Float`.
- Avoid `three/examples/*` unless a route-specific feature genuinely requires it; load those helpers behind `dynamic(..., { ssr: false })` or an interaction-triggered `import()`.
