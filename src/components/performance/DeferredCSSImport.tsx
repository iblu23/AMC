// Loaded exclusively via next/dynamic with ssr: false in DeferredStyles.tsx.
// CSS imports here are emitted by webpack as an async CSS chunk — no render-blocking
// <link> tag on SSR. Do NOT import this file directly from any server component or
// any module that is synchronously imported by the root layout.
import '@/styles/feature-components.css';
import '@/styles/motion.css';
import '@/styles/procedures-glass.css';
import '@/styles/components.deferred.css';
import '@/styles/utilities.deferred.css';

export default function DeferredCSSImport() {
    return null;
}
