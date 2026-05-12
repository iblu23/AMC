import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { SharedElement } from '@/components/motion/SharedElement';
import SmartImage from '@/components/images/SmartImage';

interface StaffMember {
    id?: number;
    name: string;
    role: string;
    image: string;
    bio: string;
    isArturSliwinski: boolean;
    slug?: string;
}

export interface StaffCardOriginRect {
    top: number;
    left: number;
    width: number;
    height: number;
    /** Viewport dimensions captured at tap time — prevents any race with resize listeners. */
    vpWidth: number;
    vpHeight: number;
}

interface StaffCarouselProps {
    specialists: StaffMember[];
    onSelectStaff: (member: StaffMember, originRect?: StaffCardOriginRect) => void;
    /** Called on first pointer-enter over any card — use to preload the modal chunk. */
    onMemberHover?: (member: StaffMember) => void;
}

// Premium portrait card with glassmorphism and refined animations
const PortraitCard = ({
    member,
    index,
    onSelectStaff,
    onMemberHover,
}: {
    member: StaffMember;
    index: number;
    onSelectStaff: (member: StaffMember, originRect?: StaffCardOriginRect) => void;
    onMemberHover?: (member: StaffMember) => void;
}) => {
    const getStaffLayoutKey = (staff: StaffMember) =>
        staff.slug || (staff.id ? String(staff.id) : staff.name.toLowerCase().replace(/\s+/g, '-'));
    const cardRef = useRef<HTMLDivElement>(null);
    const portraitRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, {
        once: true,
        amount: 0.15,
        margin: '0px 0px -100px 0px',
    });
    const prefersReducedMotion = useReducedMotion();
    const [isHovered, setIsHovered] = useState(false);
    const portraitSrc = member.image || '/images/logo/logo.webp';

    // Calculate row and column for wave effect
    const col = index % 4;
    const row = Math.floor(index / 4);

    // Spectacular stagger: wave pattern from top-left
    const waveDelay = row * 0.12 + col * 0.1;

    // Card entrance animation
    const cardVariants = {
        hidden: {
            opacity: 0,
            y: prefersReducedMotion ? 0 : 40,
            scale: prefersReducedMotion ? 1 : 0.92,
        },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
                duration: prefersReducedMotion ? 0.3 : 0.7,
                delay: waveDelay,
                ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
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
            {/* Premium Glass Card Container */}
            <div
                className="premium-staff-card relative cursor-pointer mx-auto group"
                onPointerEnter={() => onMemberHover?.(member)}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={() => {
                    const rect = portraitRef.current?.getBoundingClientRect();
                    onSelectStaff(
                        member,
                        rect
                            ? {
                                  top: rect.top,
                                  left: rect.left,
                                  width: rect.width,
                                  height: rect.height,
                                  // Snapshot viewport at exact tap time so StaffModal
                                  // never has to race against a deferred resize effect.
                                  vpWidth: window.innerWidth,
                                  vpHeight: window.innerHeight,
                              }
                            : undefined
                    );
                }}
                style={{
                    width: '20rem',
                    height: '30rem',
                    borderRadius: '1.5rem',
                }}
            >
                {/* Layer 0: Ambient glow behind card */}
                <div
                    className="absolute -inset-8 rounded-[2.5rem] blur-2xl transition-all duration-700"
                    style={{
                        background:
                            'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                        opacity: isHovered ? 0.25 : 0.12,
                    }}
                />

                {/* Layer 1: Purple/gold glow effect */}
                <div
                    className="absolute -inset-0.5 rounded-[1.6rem] blur-lg transition-all duration-500"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(206, 162, 119, 0.4) 0%, rgba(45, 32, 44, 0.3) 100%)',
                        opacity: isHovered ? 0.6 : 0.25,
                    }}
                />

                {/* Layer 2: Gradient border frame */}
                <div className="absolute inset-0 rounded-[1.5rem] p-px">
                    <div
                        className="w-full h-full rounded-[1.5rem] transition-all duration-500"
                        style={{
                            background: isHovered
                                ? 'linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(206, 162, 119, 0.6) 50%, rgba(255,255,255,0.7) 100%)'
                                : 'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(206, 162, 119, 0.25) 50%, rgba(255,255,255,0.4) 100%)',
                        }}
                    />
                </div>

                {/* Layer 3: Main glass panel */}
                <div
                    className="relative rounded-[1.5rem] overflow-hidden h-full z-10"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0.2) 100%)',
                        backdropFilter: 'blur(20px)',
                        boxShadow: isHovered
                            ? '0 25px 50px -12px rgba(0,0,0,0.25), 0 15px 30px -8px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.5)'
                            : '0 15px 35px -10px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.3)',
                    }}
                >
                    {/* Layer 4: Radial highlights */}
                    <div
                        className="absolute inset-0 rounded-[1.5rem] pointer-events-none z-20"
                        style={{
                            background:
                                'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.35) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206, 162, 119, 0.12) 0%, transparent 40%)',
                        }}
                    />

                    {/* Portrait image */}
                    <div ref={portraitRef} className="relative w-full h-full">
                        <SharedElement
                            layoutId={`staff-image-${getStaffLayoutKey(member)}`}
                            className="w-full h-full"
                        >
                            <SmartImage
                                src={portraitSrc}
                                fallbackSrc="/images/logo/logo.webp"
                                alt={member.name}
                                className="w-full h-full object-cover transition-transform duration-700"
                                fill
                                sizes="(max-width: 768px) 92vw, (max-width: 1200px) 44vw, 28vw"
                                criticalVisual
                                style={{
                                    transform: isHovered ? 'scale(1.05)' : 'scale(1)',
                                    objectPosition: '50% 15%',
                                }}
                            />
                        </SharedElement>

                        {/* Gradient overlay for text readability */}
                        <div
                            className="absolute inset-x-0 bottom-0 h-1/2 rounded-b-[1.5rem] transition-opacity duration-500"
                            style={{
                                background:
                                    'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.4) 40%, transparent 100%)',
                            }}
                        />
                    </div>

                    {/* Info section - always visible with refined styling */}
                    <section
                        className="absolute inset-x-0 bottom-0 p-5 flex flex-col z-30"
                        style={{
                            background:
                                'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 60%, transparent 100%)',
                        }}
                    >
                        {/* Name */}
                        <h2
                            className="font-script text-xl font-semibold m-0 mb-1 transition-all duration-300"
                            style={{
                                color: '#fff',
                                textShadow: '0 2px 8px rgba(0,0,0,0.3)',
                            }}
                        >
                            {member.name}
                        </h2>

                        {/* Role description */}
                        <p
                            className="text-sm leading-snug m-0 mb-3 transition-all duration-300"
                            style={{
                                color: 'rgba(255,255,255,0.85)',
                            }}
                        >
                            {member.role}
                        </p>
                    </section>
                </div>
            </div>
        </motion.div>
    );
};

export const StaffCarousel = ({
    specialists,
    onSelectStaff,
    onMemberHover,
}: StaffCarouselProps) => {
    return (
        <div data-bp="team-carousel" className="w-full mx-auto relative py-12 bg-transparent">
            {/* CSS for premium card animations */}
            <style>{`
                .premium-staff-card {
                    transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
                }
                
                .premium-staff-card:hover {
                    transform: translateY(-8px);
                }
                
                @media (prefers-reduced-motion: reduce) {
                    .premium-staff-card,
                    .premium-staff-card * {
                        transition: none !important;
                        animation: none !important;
                    }
                }
            `}</style>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 lg:gap-12 w-full relative z-10 max-w-[1600px] mx-auto px-4">
                {specialists.map((member, index) => (
                    <PortraitCard
                        key={`${member.name}-${index}`}
                        member={member}
                        index={index}
                        onSelectStaff={onSelectStaff}
                        onMemberHover={onMemberHover}
                    />
                ))}
            </div>
        </div>
    );
};

export default StaffCarousel;
