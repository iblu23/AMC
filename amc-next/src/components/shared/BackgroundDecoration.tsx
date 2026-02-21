'use client';

import { motion } from 'framer-motion';
import { CSSProperties } from 'react';

interface BackgroundDecorationProps {
    variant?: 'default' | 'hero' | 'section';
    animate?: boolean;
    className?: string;
    children?: React.ReactNode;
    customColors?: {
        primary?: string;
        secondary?: string;
    };
}

/**
 * Reusable background decoration component with animated gradient blobs
 * Used across the site for consistent visual effects
 */
const BackgroundDecoration = ({
    variant = 'default',
    animate = true,
    className = '',
    children,
    customColors,
}: BackgroundDecorationProps) => {
    const colors = {
        primary: customColors?.primary || 'var(--primary-hex)',
        secondary: customColors?.secondary || 'var(--accent-hex)',
        warm: 'var(--warm-hex)',
    };

    const getVariantStyles = () => {
        switch (variant) {
            case 'hero':
                return {
                    blob1: {
                        top: '-5%',
                        left: '-5%',
                        width: '80%',
                        height: '45%',
                        mdTop: '-10%',
                        mdLeft: '-10%',
                        mdWidth: '40%',
                        mdHeight: '40%',
                    },
                    blob2: {
                        bottom: '-5%',
                        right: '-5%',
                        width: '80%',
                        height: '45%',
                        mdBottom: '-10%',
                        mdRight: '-10%',
                        mdWidth: '40%',
                        mdHeight: '40%',
                    },
                };
            case 'section':
                return {
                    blob1: {
                        top: '-10%',
                        left: '-10%',
                        width: '40%',
                        height: '40%',
                        mdTop: '-10%',
                        mdLeft: '-10%',
                        mdWidth: '40%',
                        mdHeight: '40%',
                    },
                    blob2: {
                        bottom: '-10%',
                        right: '-10%',
                        width: '40%',
                        height: '40%',
                        mdBottom: '-10%',
                        mdRight: '-10%',
                        mdWidth: '40%',
                        mdHeight: '40%',
                    },
                };
            default:
                return {
                    blob1: {
                        top: '0',
                        left: '0',
                        width: '50%',
                        height: '50%',
                        mdTop: '0',
                        mdLeft: '0',
                        mdWidth: '30%',
                        mdHeight: '30%',
                    },
                    blob2: {
                        bottom: '0',
                        right: '0',
                        width: '50%',
                        height: '50%',
                        mdBottom: '0',
                        mdRight: '0',
                        mdWidth: '30%',
                        mdHeight: '30%',
                    },
                };
        }
    };

    const styles = getVariantStyles();

    const blob1Style: CSSProperties = {
        position: 'absolute',
        top: styles.blob1.top,
        left: styles.blob1.left,
        width: styles.blob1.width,
        height: styles.blob1.height,
        background: `${colors.primary}60`,
        filter: 'blur(60px)',
        borderRadius: '50%',
    };

    const blob2Style: CSSProperties = {
        position: 'absolute',
        bottom: styles.blob2.bottom,
        right: styles.blob2.right,
        width: styles.blob2.width,
        height: styles.blob2.height,
        background: `${colors.secondary}60`,
        filter: 'blur(60px)',
        borderRadius: '50%',
        animationDelay: '2s',
    };

    return (
        <div className={`absolute top-0 left-0 w-full h-full pointer-events-none z-0 ${className}`}>
            {/* Primary blob */}
            <motion.div
                style={blob1Style}
                className={`
                    md:top-[${styles.blob1.mdTop}]
                    md:left-[${styles.blob1.mdLeft}]
                    md:w-[${styles.blob1.mdWidth}]
                    md:h-[${styles.blob1.mdHeight}]
                    md:blur-[120px]
                    ${animate ? 'md:animate-pulse' : ''}
                `}
                initial={animate ? { opacity: 0, scale: 0.8 } : undefined}
                animate={animate ? { opacity: 1, scale: 1 } : undefined}
                transition={animate ? { duration: 1.5, ease: 'easeOut' } : undefined}
            />

            {/* Secondary blob */}
            <motion.div
                style={blob2Style}
                className={`
                    md:bottom-[${styles.blob2.mdBottom}]
                    md:right-[${styles.blob2.mdRight}]
                    md:w-[${styles.blob2.mdWidth}]
                    md:h-[${styles.blob2.mdHeight}]
                    md:blur-[120px]
                    ${animate ? 'md:animate-pulse' : ''}
                `}
                initial={animate ? { opacity: 0, scale: 0.8 } : undefined}
                animate={animate ? { opacity: 1, scale: 1 } : undefined}
                transition={animate ? { duration: 1.5, ease: 'easeOut', delay: 0.3 } : undefined}
            />

            {/* Warm accent blob */}
            <motion.div
                style={{
                    position: 'absolute',
                    top: '40%',
                    left: '50%',
                    width: '35%',
                    height: '35%',
                    background: `${colors.warm}40`,
                    filter: 'blur(80px)',
                    borderRadius: '50%',
                    animationDelay: '4s',
                }}
                initial={animate ? { opacity: 0, scale: 0.8 } : undefined}
                animate={animate ? { opacity: 1, scale: 1 } : undefined}
                transition={animate ? { duration: 1.5, ease: 'easeOut', delay: 0.6 } : undefined}
            />

            {/* Additional gradient overlays for depth */}
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 30% 20%, rgba(var(--primary-rgb),0.15) 0%, transparent 50%)' }} />
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 70% 80%, rgba(var(--accent-rgb),0.15) 0%, transparent 50%)' }} />
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(var(--primary-rgb),0.1) 0%, transparent 50%)' }} />

            {/* Content */}
            {children}
        </div>
    );
};

export default BackgroundDecoration;
