import { motion } from 'framer-motion';
import { useRef, useState, useEffect, useCallback, memo, ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Particle {
    id: number;
    x: number;
    y: number;
}

interface MagneticButtonProps {
    to: string;
    children: ReactNode;
    className?: string;
    variant?: 'primary' | 'secondary';
}

export const MagneticButton = memo(
    ({ to, children, className = '', variant = 'primary' }: MagneticButtonProps) => {
        const buttonRef = useRef<HTMLAnchorElement>(null);
        const [isHovered, setIsHovered] = useState(false);
        const [particles, setParticles] = useState<Particle[]>([]);
        const [isMobile, setIsMobile] = useState(false);

        // Detect mobile devices
        useEffect(() => {
            const checkMobile = () => {
                const mobile =
                    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
                        navigator.userAgent
                    ) ||
                    window.matchMedia('(max-width: 768px)').matches ||
                    'ontouchstart' in window;
                setIsMobile(mobile);
            };

            checkMobile();
            window.addEventListener('resize', checkMobile);
            return () => window.removeEventListener('resize', checkMobile);
        }, []);

        // Magnetic effect disabled - movement removed

        const handleMouseEnter = useCallback(() => {
            setIsHovered(true);

            // Disable particles on mobile for optimization
            if (isMobile) {
                setParticles([]);
                return;
            }

            const particleCount = 4;
            const newParticles = Array.from({ length: particleCount }, (_, i) => ({
                id: Date.now() + i,
                x: Math.random() * 100 - 50,
                y: Math.random() * 100 - 50,
            }));
            setParticles(newParticles);
        }, [isMobile]);

        const handleMouseLeave = useCallback(() => {
            setIsHovered(false);
            setParticles([]);
        }, []);

        useEffect(() => {
            const button = buttonRef.current;
            if (!button) return;

            button.addEventListener('mouseenter', handleMouseEnter);
            button.addEventListener('mouseleave', handleMouseLeave);

            return () => {
                button.removeEventListener('mouseenter', handleMouseEnter);
                button.removeEventListener('mouseleave', handleMouseLeave);
            };
        }, [handleMouseEnter, handleMouseLeave]);

        return (
            <motion.div className="relative inline-block w-full sm:w-auto">
                <Link
                    ref={buttonRef}
                    to={to}
                    className={`btn-premium ${className}`}
                    style={{
                        // Disable magnetic transform completely
                        transform: 'none',
                    }}
                >
                    {children}
                </Link>

                {/* Particle effects - simplified on mobile */}
                {isHovered &&
                    particles.map((particle) => (
                        <motion.div
                            key={particle.id}
                            initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                            animate={{
                                opacity: [0, 1, 0],
                                scale: [0, 1, 0],
                                x: particle.x,
                                y: particle.y,
                            }}
                            transition={{
                                duration: isMobile ? 1 : 1.5,
                                repeat: Infinity,
                                repeatDelay: 0.5,
                                ease: 'easeOut',
                            }}
                            style={{
                                position: 'absolute',
                                left: '50%',
                                top: '50%',
                                width: isMobile ? '6px' : '8px',
                                height: isMobile ? '6px' : '8px',
                                borderRadius: '50%',
                                background:
                                    variant === 'primary'
                                        ? 'linear-gradient(135deg, #9b7ba8, #6f4d7c)'
                                        : 'linear-gradient(135deg, rgba(155, 123, 168, 0.5), rgba(111, 77, 124, 0.5))',
                                boxShadow: '0 0 10px rgba(155, 123, 168, 0.8)',
                                pointerEvents: 'none',
                                zIndex: -1,
                            }}
                        />
                    ))}
                {/* Ambient glow layer - disabled on mobile for performance */}
                {isHovered && !isMobile && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 0.4, scale: 1.2 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.3 }}
                        style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: '150%',
                            height: '150%',
                            borderRadius: '9999px',
                            background:
                                variant === 'primary'
                                    ? 'radial-gradient(circle, rgba(111, 77, 124, 0.4) 0%, transparent 70%)'
                                    : 'radial-gradient(circle, rgba(111, 77, 124, 0.2) 0%, transparent 70%)',
                            pointerEvents: 'none',
                            zIndex: -2,
                            filter: 'blur(20px)',
                        }}
                    />
                )}
            </motion.div>
        );
    }
);

MagneticButton.displayName = 'MagneticButton';
