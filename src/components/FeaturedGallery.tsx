import { Component, type ReactNode } from 'react';
import InteractiveGallery from './InteractiveGallery';
import { GlassPanel } from './shared/GlassPanel';

// Local error boundary to prevent gallery crashes from breaking the whole section
class GalleryErrorBoundary extends Component<
    { children: ReactNode },
    { hasError: boolean; error?: Error }
> {
    state = { hasError: false, error: undefined as Error | undefined };

    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error('FeaturedGallery: ErrorBoundary caught:', error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="w-full h-full min-h-[400px] flex items-center justify-center rounded-[2rem] bg-gradient-to-br from-primary/5 to-accent/5">
                    <div className="text-center space-y-3 p-8">
                        <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                            <svg
                                className="w-8 h-8 text-primary/40"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                            </svg>
                        </div>
                        <p className="text-sm text-foreground/50 font-light">Galeria wnętrz</p>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

const FeaturedGallery = () => {
    return (
        <GlassPanel
            data-bp="featured-gallery"
            className="h-full min-h-[400px]"
            showDecorations={false}
            hoverScale={1.01}
            hoverY={-2}
        >
            <GalleryErrorBoundary>
                <InteractiveGallery className="w-full h-full relative z-10" />
            </GalleryErrorBoundary>
        </GlassPanel>
    );
};

export default FeaturedGallery;
