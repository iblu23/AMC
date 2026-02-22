'use client';

import { Component, type ReactNode } from 'react';

interface WebGLErrorBoundaryProps {
    children: ReactNode;
    fallback: ReactNode;
    onError?: (error: Error) => void;
}

interface WebGLErrorBoundaryState {
    hasError: boolean;
}

/**
 * Error boundary specifically for WebGL/3D components.
 * Catches runtime errors from Three.js, WebGL context loss, and shader compilation failures.
 * Falls back to a CSS-only gradient that matches the design system.
 */
export class WebGLErrorBoundary extends Component<
    WebGLErrorBoundaryProps,
    WebGLErrorBoundaryState
> {
    constructor(props: WebGLErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(): WebGLErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error): void {
        this.props.onError?.(error);
    }

    render(): ReactNode {
        if (this.state.hasError) {
            return this.props.fallback;
        }
        return this.props.children;
    }
}
