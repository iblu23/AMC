import Image from 'next/image';
import { motion } from 'framer-motion';

interface TeamMember {
    name: string;
    role: string;
    image: string;
    desc: string;
}

const Staff = () => {
    const team: TeamMember[] = [
        {
            name: 'dr n. med. Artur Śliwiński',
            role: 'Chirurg Plastyczny',
            image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            desc: 'Specjalista z wieloletnim doświadczeniem w zakresie chirurgii estetycznej.',
        },
        {
            name: 'Lek. med. Anna Kowalska',
            role: 'Dermatolog Estetyczny',
            image: 'https://images.unsplash.com/photo-1559839734-2b71f153678e?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            desc: 'Ekspert w dziedzinie laseroterapii i odmładzania skóry.',
        },
        {
            name: 'Mgr Joanna Nowak',
            role: 'Kosmetolog',
            image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            desc: 'Specjalizuje się w zaawansowanych kuracjach pielęgnacyjnych.',
        },
    ];

    return (
        <section id="zespol" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20">
                {/* Premium Intro Header */}
                <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative max-w-2xl mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[1.75rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[1.75rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[1.75rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[1.75rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-6 py-8 md:px-10 md:py-10">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-6"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.1 }}
                                            >
                                                <div className="relative w-10 h-10 md:w-12 md:h-12">
                                                    <Image
                                                        src="/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-0.5"
                                                        sizes="(max-width: 768px) 40px, 48px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-lg"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title */}
                                            <motion.h2
                                                className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-[1.2] text-center mb-5"
                                                initial={{ opacity: 0, y: 20 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.2 }}
                                            >
                                                <span className="text-foreground">Nasz Zespół</span>
                                            </motion.h2>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-5"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.6, delay: 0.3 }}
                                            >
                                                <div className="h-px w-20 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Subtitle */}
                                            <motion.p
                                                className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed text-center"
                                                initial={{ opacity: 0, y: 15 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.4 }}
                                            >
                                                <span className="text-foreground/80">
                                                    Poznaj naszych ekspertów, którzy z pasją dbają o
                                                    Twoje zdrowie i wygląd.
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center mt-5"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.4, delay: 0.5 }}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1 h-1 rounded-full bg-primary/40" />
                                                    <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    {team.map((member, index) => (
                        <div key={index} className="group">
                            <div className="relative overflow-hidden rounded-3xl aspect-[3/4] mb-6 shadow-xl border border-primary/10 bg-card">
                                <Image
                                    src={member.image}
                                    alt={member.name}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                    width={400}
                                    height={533}
                                    unoptimized
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-8">
                                    <p className="text-white text-sm leading-relaxed">
                                        {member.desc}
                                    </p>
                                </div>
                            </div>
                            <h3 className="text-xl font-normal text-primary mb-1">{member.name}</h3>
                            <p className="text-[#5a4565] font-medium">{member.role}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Staff;
