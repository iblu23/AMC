import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

interface StaffMember {
    name: string;
    role: string;
    image: string;
    bio: string;
    isArturSliwinski: boolean;
}

interface StaffCarouselProps {
    specialists: StaffMember[];
    onSelectStaff: (member: StaffMember) => void;
}

// Project theme colors - purple medical aesthetic
const THEME = {
    primary: '#6e6185', // Primary purple
    primaryLight: '#9b7fb2', // Light purple accent
    primaryDark: '#583d63', // Dark purple
    accent: '#b395ca', // Soft lavender accent
    glow: 'rgba(110, 97, 133, 0.5)', // Primary glow
    glowLight: 'rgba(179, 149, 202, 0.4)', // Light accent glow
    border: 'rgba(155, 127, 178, 0.6)', // Border color
};

// Spectacular portrait card with wild scroll-triggered animation
const PortraitCard = ({
    member,
    index,
    onSelectStaff,
    _totalCards,
}: {
    member: StaffMember;
    index: number;
    onSelectStaff: (member: StaffMember) => void;
    _totalCards: number;
}) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, {
        once: true,
        amount: 0.15,
        margin: '0px 0px -100px 0px',
    });
    const prefersReducedMotion = useReducedMotion();
    const [imageHovered, setImageHovered] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    // Calculate row and column for wave effect
    const col = index % 4;
    const row = Math.floor(index / 4);

    // Spectacular stagger: wave pattern from top-left
    const waveDelay = row * 0.15 + col * 0.12;

    // Wild animation variants - spectacular entrance
    const cardVariants = {
        hidden: {
            opacity: 0,
            y: prefersReducedMotion ? 0 : 80,
            x: prefersReducedMotion ? 0 : col < 2 ? -40 : 40,
            scale: prefersReducedMotion ? 1 : 0.6,
            rotateX: prefersReducedMotion ? 0 : 45,
            rotateY: prefersReducedMotion ? 0 : col < 2 ? -15 : 15,
            filter: prefersReducedMotion ? 'blur(0px)' : 'blur(20px)',
        },
        visible: {
            opacity: 1,
            y: 0,
            x: 0,
            scale: 1,
            rotateX: 0,
            rotateY: 0,
            filter: 'blur(0px)',
            transition: {
                duration: prefersReducedMotion ? 0.3 : 1.2,
                delay: waveDelay,
                ease: [0.16, 1, 0.3, 1], // Spectacular spring-like ease
                opacity: { duration: 0.8, delay: waveDelay },
                filter: { duration: 0.6, delay: waveDelay + 0.2 },
                scale: {
                    type: 'spring',
                    stiffness: 200,
                    damping: 20,
                    delay: waveDelay,
                },
            },
        },
    };

    // Glow ring animation
    const glowVariants = {
        hidden: {
            opacity: 0,
            scale: 0.8,
        },
        visible: {
            opacity: [0, 1, 0.7],
            scale: [0.8, 1.15, 1],
            transition: {
                duration: 1.5,
                delay: waveDelay + 0.3,
                ease: 'easeOut',
                times: [0, 0.4, 1],
            },
        },
    };

    // Info panel with dramatic slide-up
    const infoVariants = {
        hidden: {
            opacity: 0,
            y: prefersReducedMotion ? 0 : 60,
            scale: 0.9,
            rotateX: prefersReducedMotion ? 0 : 20,
        },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            transition: {
                duration: prefersReducedMotion ? 0.2 : 0.8,
                delay: waveDelay + 0.5,
                ease: [0.16, 1, 0.3, 1],
            },
        },
    };

    // Shimmer line animation
    const shimmerVariants = {
        hidden: {
            x: '-100%',
            opacity: 0,
        },
        visible: {
            x: '200%',
            opacity: [0, 1, 1, 0],
            transition: {
                duration: 1.2,
                delay: waveDelay + 0.8,
                ease: 'easeInOut',
            },
        },
    };

    return (
        <motion.div
            ref={cardRef}
            className="flex flex-col items-center perspective-1000"
            style={{ perspective: '1000px' }}
            initial="hidden"
            animate={isInView ? 'visible' : 'hidden'}
            variants={cardVariants}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Outer glow ring - using project purple theme */}
            <motion.div
                className="absolute -inset-4 rounded-[50px] pointer-events-none"
                style={{
                    background: `linear-gradient(135deg, ${THEME.primary}, ${THEME.accent}, ${THEME.primaryLight})`,
                    filter: 'blur(20px)',
                }}
                variants={glowVariants}
            />

            {/* Secondary pulsing glow */}
            <motion.div
                className="absolute -inset-2 rounded-[45px] pointer-events-none"
                style={{
                    background: `radial-gradient(ellipse at center, ${THEME.glow}, transparent 70%)`,
                }}
                animate={
                    isInView
                        ? {
                              opacity: [0.3, 0.6, 0.3],
                              scale: [1, 1.05, 1],
                          }
                        : {}
                }
                transition={{
                    duration: 3,
                    repeat: Infinity,
                    delay: waveDelay + 1,
                    ease: 'easeInOut',
                }}
            />

            <motion.div
                className="h-[320px] sm:h-[379px] w-[260px] sm:w-[300px] rounded-[30px] sm:rounded-[40px] overflow-hidden relative cursor-pointer preserve-3d mx-auto"
                style={{
                    transformStyle: 'preserve-3d',
                    boxShadow: isHovered
                        ? `0 30px 60px -15px ${THEME.glow}, 0 0 80px ${THEME.glowLight}, inset 0 0 30px rgba(255,255,255,0.1)`
                        : `0 20px 40px -10px rgba(0, 0, 0, 0.3), 0 0 40px ${THEME.glowLight}`,
                    transition: 'box-shadow 0.5s ease, transform 0.5s ease',
                    transform: isHovered
                        ? 'translateY(-10px) scale(1.03)'
                        : 'translateY(0) scale(1)',
                }}
                onClick={() => onSelectStaff(member)}
                whileHover={{
                    rotateY: 5,
                    rotateX: -5,
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
                {/* Animated border gradient - project purple theme */}
                <motion.div
                    className="absolute -inset-[2px] rounded-[42px] z-0"
                    style={{
                        background: `linear-gradient(135deg, ${THEME.primary}, ${THEME.accent}, ${THEME.primaryLight}, ${THEME.primary})`,
                        backgroundSize: '300% 300%',
                    }}
                    animate={
                        isInView
                            ? {
                                  backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                              }
                            : {}
                    }
                    transition={{
                        duration: 4,
                        repeat: Infinity,
                        delay: waveDelay + 0.5,
                        ease: 'linear',
                    }}
                />

                {/* Inner content container */}
                <div className="absolute inset-[2px] rounded-[38px] overflow-hidden bg-black">
                    {/* Portrait image with spectacular zoom on hover */}
                    <div className="portrait-image-container w-full h-full relative overflow-hidden">
                        <motion.img
                            src={member.image}
                            alt={member.name}
                            className="w-full h-full object-cover"
                            style={{
                                objectPosition: imageHovered ? 'left center' : 'center',
                            }}
                            animate={{
                                scale: imageHovered ? 2 : 1,
                            }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            onMouseEnter={() => setImageHovered(true)}
                            onMouseLeave={() => setImageHovered(false)}
                        />

                        {/* Dramatic light sweep on entry */}
                        <motion.div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.4) 50%, transparent 60%)',
                            }}
                            variants={shimmerVariants}
                        />

                        {/* Vignette overlay with purple tint */}
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background: `radial-gradient(ellipse at center, transparent 50%, ${THEME.primaryDark}40 100%)`,
                            }}
                        />
                    </div>

                    {/* Name and title panel - spectacular slide-up */}
                    <motion.div
                        className="absolute bottom-0 left-0 right-0 overflow-hidden portrait-info"
                        style={{
                            background: `linear-gradient(to top, ${THEME.primaryDark}f5 0%, ${THEME.primaryDark}cc 60%, transparent 100%)`,
                            backdropFilter: 'blur(10px)',
                        }}
                        variants={infoVariants}
                    >
                        <div className="text-center p-4 pt-8">
                            {/* Animated name with glow */}
                            <motion.h3
                                className="font-script text-lg font-semibold text-white relative"
                                animate={
                                    isInView
                                        ? {
                                              textShadow: [
                                                  `0 0 20px ${THEME.glow}`,
                                                  `0 0 30px ${THEME.accent}`,
                                                  `0 0 15px ${THEME.glowLight}`,
                                              ],
                                          }
                                        : {}
                                }
                                transition={{
                                    duration: 2,
                                    delay: waveDelay + 0.7,
                                    times: [0, 0.3, 1],
                                }}
                            >
                                {member.name}
                            </motion.h3>

                            {/* Role with gradient reveal - project purple theme */}
                            <motion.p
                                className="font-script-italic text-sm mt-1"
                                style={{
                                    background: `linear-gradient(90deg, ${THEME.primaryLight}, ${THEME.accent})`,
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text',
                                }}
                                initial={{ opacity: 0, y: 10 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{
                                    duration: 0.6,
                                    delay: waveDelay + 0.9,
                                    ease: [0.16, 1, 0.3, 1],
                                }}
                            >
                                {member.role}
                            </motion.p>
                        </div>

                        {/* Bottom accent line - project purple theme */}
                        <motion.div
                            className="h-[2px] mx-auto"
                            style={{
                                background: `linear-gradient(90deg, transparent, ${THEME.primary}, ${THEME.accent}, ${THEME.primary}, transparent)`,
                            }}
                            initial={{ width: 0, opacity: 0 }}
                            animate={isInView ? { width: '80%', opacity: 1 } : {}}
                            transition={{
                                duration: 0.8,
                                delay: waveDelay + 1,
                                ease: [0.16, 1, 0.3, 1],
                            }}
                        />
                    </motion.div>
                </div>
            </motion.div>
        </motion.div>
    );
};

export const StaffCarousel = ({ specialists, onSelectStaff }: StaffCarouselProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(containerRef, { once: true, amount: 0.1 });

    return (
        <div
            ref={containerRef}
            className="container min-h-[600px] sm:h-[150vh] sm:min-h-[900px] w-full max-h-[1200px] max-w-[1280px] flex justify-center items-center mx-auto p-4 sm:p-8 relative"
        >
            {/* Background ambient glow - project purple theme */}
            <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : {}}
                transition={{ duration: 2 }}
            >
                <div
                    className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full"
                    style={{
                        background: `radial-gradient(circle, ${THEME.glow}, transparent 70%)`,
                        filter: 'blur(60px)',
                    }}
                />
                <div
                    className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full"
                    style={{
                        background: `radial-gradient(circle, ${THEME.glowLight}, transparent 70%)`,
                        filter: 'blur(60px)',
                    }}
                />
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8 max-w-[1280px] mx-auto relative z-10">
                {specialists.map((member, index) => (
                    <PortraitCard
                        key={`${member.name}-${index}`}
                        member={member}
                        index={index}
                        onSelectStaff={onSelectStaff}
                        _totalCards={specialists.length}
                    />
                ))}
            </div>
        </div>
    );
};

export default StaffCarousel;
