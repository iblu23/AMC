import { motion } from 'framer-motion';
import { useRef, useState, useEffect, useCallback, memo } from 'react';
import { Link } from 'react-router-dom';

interface MagneticButtonProps {
    to: string;
    children: React.ReactNode;
    className?: string;
    variant?: 'primary' | 'secondary';
}

export const MagneticButton = memo(
    ({ to, children, className = '', variant = 'primary' }: MagneticButtonProps) => {
        const buttonRef = useRef<HTMLAnchorElement>(null);
        const [position, setPosition] = useState({ x: 0, y: 0 });
        const [isHovered, setIsHovered] = useState(false);
        const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([]);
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

        const handleMouseMove = useCallback(
            (e: MouseEvent) => {
                // Disable magnetic effect on mobile
                if (isMobile) return;

                const button = buttonRef.current;
                if (!button) return;

                const rect = button.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;

                const deltaX = (e.clientX - centerX) * 0.3;
                const deltaY = (e.clientY - centerY) * 0.3;

                setPosition({ x: deltaX, y: deltaY });
            },
            [isMobile]
        );

        const handleMouseEnter = useCallback(() => {
            setIsHovered(true);
            // Reduce particles on mobile: 2 instead of 4
            const particleCount = isMobile ? 2 : 4;
            const newParticles = Array.from({ length: particleCount }, (_, i) => ({
                id: Date.now() + i,
                x: Math.random() * 100 - 50,
                y: Math.random() * 100 - 50,
            }));
            setParticles(newParticles);
        }, [isMobile]);

        const handleMouseLeave = useCallback(() => {
            setPosition({ x: 0, y: 0 });
            setIsHovered(false);
            setParticles([]);
        }, []);

        useEffect(() => {
            const button = buttonRef.current;
            if (!button) return;

            button.addEventListener('mousemove', handleMouseMove);
            button.addEventListener('mouseenter', handleMouseEnter);
            button.addEventListener('mouseleave', handleMouseLeave);

            return () => {
                button.removeEventListener('mousemove', handleMouseMove);
                button.removeEventListener('mouseenter', handleMouseEnter);
                button.removeEventListener('mouseleave', handleMouseLeave);
            };
        }, [handleMouseMove, handleMouseEnter, handleMouseLeave]);

        return (
            <motion.div
                style={{
                    position: 'relative',
                    display: 'inline-block',
                }}
            >
                <Link
                    ref={buttonRef}
                    to={to}
                    className={`btn-premium ${className}`}
                    style={{
                        // Disable magnetic transform on mobile
                        transform: isMobile
                            ? 'none'
                            : `translate(${position.x}px, ${position.y}px)`,
                        transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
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
