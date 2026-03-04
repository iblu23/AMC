# 3D Components Documentation

This directory contains React Three Fiber components for creating immersive 3D experiences in the AMC website.

## Components

### Scene3D

The main 3D canvas wrapper that provides lighting, camera, and controls.

```jsx
import { Scene3D } from './components/3d';

<Scene3D cameraPosition={[0, 0, 5]} enableControls={true}>
    {/* Your 3D content here */}
</Scene3D>;
```

**Props:**

- `cameraPosition` - Array of [x, y, z] coordinates for camera position (default: [0, 0, 5])
- `enableControls` - Enable orbit controls for user interaction (default: true)
- `children` - 3D objects to render in the scene

**Adaptive Features:**

- GPU tier detection on initialization using `WebGLRenderer.capabilities` + `navigator.hardwareConcurrency`
- Automatic high/mid/low quality profiles for DPR, antialiasing, shadows, and shadow map resolution
- `AdaptiveDpr` + `PerformanceMonitor` driven degradation under sustained sub-45 FPS load
- Automatic WebGL fallback to CSS Houdini-based animated background when GPU acceleration is unavailable

### MedicalModel

Animated 3D shapes with distance-based LOD switching, perfect for medical/aesthetic themes.

```jsx
import { MedicalModel } from './components/3d';

<MedicalModel type="sphere" color="#4f46e5" autoRotate={true} />;
```

**Props:**

- `type` - Shape type: 'sphere', 'box', or 'torus' (default: 'sphere')
- `color` - Hex color code (default: '#4f46e5')
- `autoRotate` - Enable automatic rotation (default: true)

**Features:**

- Hover effects with scale animation
- Three.js `LOD` object with near/high-poly, mid, and far/low-poly meshes
- Floating animation

### ParticleField

Instanced shader-based ambient motion field for background effects.

```jsx
import { ParticleField } from './components/3d';

<ParticleField count={1000} color="#4f46e5" />;
```

**Props:**

- `count` - Number of particles (default: 1000)
- `color` - Particle color (default: '#4f46e5')

**Features:**

- Custom GLSL vertex sine-wave displacement
- Noise-style color shifts in fragment shader
- Instanced rendering + uniform caching for performance

### AnimatedLogo3D

3D text logo with glass-like transmission material.

```jsx
import { AnimatedLogo3D } from './components/3d';

<AnimatedLogo3D text="AMC" color="#4f46e5" />;
```

**Props:**

- `text` - Text to display (default: 'AMC')
- `color` - Text color (default: '#4f46e5')

**Features:**

- Glass transmission effect
- Chromatic aberration
- Smooth animation

### Hero3D

Complete hero section with 3D background.

```jsx
import { Hero3D } from './components/3d';

<Hero3D />;
```

**Features:**

- Particle field background
- Animated medical model
- Overlay text content
- Fully responsive

## Usage Examples

### Basic Scene

```jsx
import { Scene3D, MedicalModel } from './components/3d';

function MyComponent() {
    return (
        <div className="h-screen">
            <Scene3D>
                <MedicalModel type="sphere" color="#6366f1" />
            </Scene3D>
        </div>
    );
}
```

### Complex Scene

```jsx
import { Scene3D, MedicalModel, ParticleField } from './components/3d';

function ComplexScene() {
    return (
        <div className="h-screen">
            <Scene3D cameraPosition={[0, 0, 10]}>
                <ParticleField count={2000} color="#4f46e5" />
                <MedicalModel type="torus" color="#6366f1" />
                <MedicalModel type="sphere" color="#8b5cf6" />
            </Scene3D>
        </div>
    );
}
```

### Hero Section

```jsx
import { Hero3D } from './components/3d';

function HomePage() {
    return (
        <div>
            <Hero3D />
            {/* Rest of your page content */}
        </div>
    );
}
```

## Performance Tips

1. **Lazy Loading**: Use React.lazy() to load 3D components only when needed

```jsx
const Hero3D = lazy(() => import('./components/3d/Hero3D'));
```

2. **Particle Count**: Reduce particle count on mobile devices

```jsx
const isMobile = window.innerWidth < 768;
<ParticleField count={isMobile ? 500 : 1000} />;
```

3. **Suspense Boundaries**: Always wrap 3D components in Suspense

```jsx
<Suspense fallback={<Loader />}>
    <Hero3D />
</Suspense>
```

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

WebGL is preferred; non-WebGL and disabled-acceleration environments automatically use CSS fallback animation.

## Dependencies

- `@react-three/fiber` - React renderer for Three.js
- `@react-three/drei` - Helper components and abstractions
- `three` - 3D library

## Backend Integration

These components are client-side only. For server-side rendering (SSR):

1. Use dynamic imports with `ssr: false`
2. Check for `window` object before rendering
3. Provide fallback content for non-WebGL browsers

```jsx
const Hero3D = dynamic(() => import('./components/3d/Hero3D'), {
    ssr: false,
    loading: () => <div>Loading 3D content...</div>,
});
```

## Customization

All components accept standard Three.js props and can be extended with additional materials, geometries, and effects from `@react-three/drei`.

## Troubleshooting

**Black screen**: Check browser WebGL support
**Performance issues**: Reduce particle count or disable shadows
**Import errors**: Ensure all dependencies are installed

For more information, visit:

- [React Three Fiber Docs](https://docs.pmnd.rs/react-three-fiber)
- [Three.js Docs](https://threejs.org/docs/)
- [Drei Components](https://github.com/pmndrs/drei)
