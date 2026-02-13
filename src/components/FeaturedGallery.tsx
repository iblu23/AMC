import { Component, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import InteractiveGallery from './InteractiveGallery';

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
        <motion.div
            data-bp="featured-gallery"
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative group h-full flex flex-col min-h-[400px]"
            whileHover={{
                scale: 1.005,
                y: -4,
                transition: { duration: 0.4, ease: 'easeOut' },
            }}
            style={{ willChange: 'transform' }}
        >
            {/* Layer 1: Glow effect — matches Hero */}
            <div
                className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500"
                style={{
                    background:
                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                    opacity: '0.2',
                }}
            />

            {/* Layer 2: Glass Panel Container — matches Hero */}
            <div className="relative rounded-[2rem] bg-white/40 dark:bg-black/20 backdrop-blur-xl shadow-2xl border border-white/40 dark:border-white/10 transition-all duration-500 overflow-hidden flex-1">
                {/* Inner Shimmer — matches Hero */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                <GalleryErrorBoundary>
                    <InteractiveGallery className="w-full h-full relative z-10" />
                </GalleryErrorBoundary>
            </div>
        </motion.div>
    );
};

export default FeaturedGallery;
