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

// Premium portrait card with aspect ratio change effect
const PortraitCard = ({
    member,
    index,
    onSelectStaff,
}: {
    member: StaffMember;
    index: number;
    onSelectStaff: (member: StaffMember) => void;
}) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, {
        once: true,
        amount: 0.15,
        margin: '0px 0px -100px 0px',
    });
    const prefersReducedMotion = useReducedMotion();
    const [isHovered, setIsHovered] = useState(false);

    // Calculate row and column for wave effect
    const col = index % 4;
    const row = Math.floor(index / 4);

    // Spectacular stagger: wave pattern from top-left
    const waveDelay = row * 0.15 + col * 0.12;

    // Card entrance animation
    const cardVariants = {
        hidden: {
            opacity: 0,
            y: prefersReducedMotion ? 0 : 60,
            scale: prefersReducedMotion ? 1 : 0.8,
            filter: prefersReducedMotion ? 'blur(0px)' : 'blur(10px)',
        },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
            transition: {
                duration: prefersReducedMotion ? 0.3 : 0.8,
                delay: waveDelay,
                ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
            },
        },
    };

    return (
        <motion.div
            ref={cardRef}
            className="flex flex-col items-center"
            initial="hidden"
            animate={isInView ? 'visible' : 'hidden'}
            variants={cardVariants}
        >
            {/* Premium Card Container */}
            <div
                className="premium-staff-card relative cursor-pointer mx-auto"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={() => onSelectStaff(member)}
                style={{
                    width: '21.6rem',
                    height: '32.4rem',
                    borderRadius: '1.5rem',
                    padding: '0.4rem',
                    background: 'hsl(var(--background))',
                    overflow: 'hidden',
                    position: 'relative',
                }}
            >
                {/* Animated conic gradient border - matching hero icon panels */}
                <div
                    className="staff-card-border absolute -inset-[3px] rounded-[1.6rem] z-0 transition-opacity duration-500"
                    style={{
                        opacity: isHovered ? 1 : 0.9,
                    }}
                />

                {/* Card inner content */}
                <div
                    className="relative rounded-[1.25rem] overflow-hidden h-full z-10"
                    style={{ background: 'hsl(var(--background))' }}
                >
                    {/* Backdrop blur panel at bottom */}
                    <div
                        className="absolute bottom-[0.4rem] left-[0.4rem] z-20 pointer-events-none transition-transform duration-300"
                        style={{
                            width: 'calc(100% - 0.8rem)',
                            height: '30%',
                            maskImage: 'linear-gradient(transparent, rgba(0,0,0,0.9) 80%)',
                            WebkitMaskImage: 'linear-gradient(transparent, rgba(0,0,0,0.9) 80%)',
                            backdropFilter: 'blur(0.8rem)',
                            borderRadius: '0 0 1rem 1rem',
                            transform: isHovered ? 'translateY(100%)' : 'translateY(0)',
                        }}
                    />

                    {/* Portrait image with aspect ratio change */}
                    <img
                        src={member.image}
                        alt={member.name}
                        className="w-full object-cover rounded-[1.1rem] transition-all duration-300"
                        style={{
                            aspectRatio: isHovered ? '1 / 1' : '2 / 3',
                            objectPosition: isHovered ? '50% 10%' : '50% 5%',
                            display: 'block',
                        }}
                    />

                    {/* Info section - revealed on hover */}
                    <section
                        className="px-4 pt-3 pb-4 flex flex-col"
                        style={{
                            height: 'calc(33.3333% - 0.5rem)',
                        }}
                    >
                        {/* Name */}
                        <h2
                            className="font-script text-xl font-semibold m-0 mb-2 transition-all duration-300"
                            style={{
                                color: isHovered ? 'hsl(var(--foreground))' : '#fff',
                                opacity: isHovered ? 1 : 0,
                                transform: isHovered ? 'translateY(0)' : 'translateY(-200%)',
                                marginBottom: isHovered ? '0.5rem' : '1rem',
                            }}
                        >
                            {member.name}
                        </h2>

                        {/* Role description */}
                        <p
                            className="text-sm leading-snug m-0 transition-all duration-300"
                            style={{
                                color: 'hsl(var(--muted-foreground))',
                                opacity: isHovered ? 1 : 0,
                                transform: isHovered ? 'translateY(0)' : 'translateY(100%)',
                                transitionDelay: isHovered ? '0.1s' : '0s',
                            }}
                        >
                            {member.role}
                        </p>

                        {/* Action row */}
                        <div
                            className="flex-1 flex items-end justify-between mt-2 transition-all duration-300"
                            style={{
                                opacity: isHovered ? 1 : 0,
                                transform: isHovered ? 'translateY(0)' : 'translateY(100%)',
                                transitionDelay: isHovered ? '0.15s' : '0s',
                            }}
                        >
                            {/* Tag/specialty indicator */}
                            <span
                                className="text-xs font-medium"
                                style={{ color: 'hsl(var(--primary))' }}
                            >
                                {member.isArturSliwinski ? 'Dyrektor' : 'Specjalista'}
                            </span>

                            {/* View profile button */}
                            <button
                                className="relative px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200"
                                style={{
                                    background: 'hsl(var(--accent))',
                                    color: 'hsl(var(--foreground))',
                                    border: 'none',
                                    cursor: 'pointer',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'hsl(var(--accent))';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'hsl(var(--accent))';
                                }}
                            >
                                <span className="flex items-center gap-1">
                                    <span>Zobacz</span>
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                        <path
                                            d="M4.5 2.5L8 6L4.5 9.5"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </span>
                            </button>
                        </div>
                    </section>

                    {/* Vignette overlay - visible when not hovered */}
                    <div
                        className="absolute inset-0 pointer-events-none rounded-[1.1rem] transition-opacity duration-300"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, transparent 40%, rgba(var(--muted-foreground-rgb), 0.38) 100%)',
                            opacity: isHovered ? 0 : 1,
                        }}
                    />

                    {/* Name overlay when not hovered */}
                    <div
                        className="absolute bottom-0 left-0 right-0 p-4 text-center transition-opacity duration-300 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(to top, rgba(var(--muted-foreground-rgb), 0.8) 0%, transparent 100%)',
                            opacity: isHovered ? 0 : 1,
                        }}
                    >
                        <h3 className="font-script text-lg font-semibold" style={{ color: '#fff' }}>
                            {member.name}
                        </h3>
                        <p
                            className="text-sm mt-1"
                            style={{
                                background:
                                    'linear-gradient(90deg, hsl(var(--accent)), hsl(var(--primary)))',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text',
                            }}
                        >
                            {member.role}
                        </p>
                    </div>
                </div>

                {/* External glow shadow on hover */}
                <div
                    className="absolute inset-0 rounded-[1.5rem] -z-10 transition-all duration-500"
                    style={{
                        boxShadow: isHovered
                            ? '0 25px 50px -12px rgba(var(--primary-rgb), 0.5), 0 15px 30px -8px rgba(var(--accent-rgb), 0.4)'
                            : '0 10px 30px -10px rgba(0, 0, 0, 0.2)',
                    }}
                />
            </div>
        </motion.div>
    );
};

export const StaffCarousel = ({ specialists, onSelectStaff }: StaffCarouselProps) => {
    return (
        <div
            data-bp="team-carousel"
            className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 relative py-12 bg-transparent"
        >
            {/* CSS for conic gradient border animation - matching hero icons */}
            <style>{`
                @property --staff-gradient-angle {
                    syntax: '<angle>';
                    initial-value: 0deg;
                    inherits: false;
                }
                
                @keyframes staffBorderSpin {
                    0% { --staff-gradient-angle: 0deg; }
                    100% { --staff-gradient-angle: 360deg; }
                }
                
                .staff-card-border {
                    background: conic-gradient(from var(--staff-gradient-angle),
                        rgba(var(--primary-rgb), 0.2) 0deg,
                        rgba(255, 255, 255, 0.95) 40deg,
                        rgba(var(--primary-rgb), 0.3) 80deg,
                        rgba(var(--primary-rgb), 0.2) 120deg,
                        rgba(255, 255, 255, 0.95) 160deg,
                        rgba(var(--primary-rgb), 0.3) 200deg,
                        rgba(var(--primary-rgb), 0.2) 240deg,
                        rgba(255, 255, 255, 0.95) 280deg,
                        rgba(var(--primary-rgb), 0.3) 320deg,
                        rgba(var(--primary-rgb), 0.2) 360deg);
                    animation: staffBorderSpin 6.2s linear infinite;
                }
                
                .dark .staff-card-border {
                    background: conic-gradient(from var(--staff-gradient-angle),
                        rgba(var(--accent-rgb), 0.3) 0deg,
                        rgba(255, 255, 255, 0.8) 40deg,
                        rgba(var(--primary-rgb), 0.4) 80deg,
                        rgba(var(--accent-rgb), 0.3) 120deg,
                        rgba(255, 255, 255, 0.8) 160deg,
                        rgba(var(--primary-rgb), 0.4) 200deg,
                        rgba(var(--accent-rgb), 0.3) 240deg,
                        rgba(255, 255, 255, 0.8) 280deg,
                        rgba(var(--primary-rgb), 0.4) 320deg,
                        rgba(var(--accent-rgb), 0.3) 360deg);
                }
                
                .premium-staff-card {
                    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                
                .premium-staff-card:hover {
                    transform: scale(1.02);
                }
                
                .premium-staff-card:hover .staff-card-border {
                    animation: staffBorderSpin 3.1s linear infinite;
                }
                
                @media (prefers-reduced-motion: reduce) {
                    .premium-staff-card,
                    .premium-staff-card *,
                    .staff-card-border {
                        transition: none !important;
                        animation: none !important;
                    }
                }
            `}</style>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-9 lg:gap-12 w-full relative z-10">
                {specialists.map((member, index) => (
                    <PortraitCard
                        key={`${member.name}-${index}`}
                        member={member}
                        index={index}
                        onSelectStaff={onSelectStaff}
                    />
                ))}
            </div>
        </div>
    );
};

export default StaffCarousel;
