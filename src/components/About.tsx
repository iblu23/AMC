import { motion } from 'framer-motion';
import { Target, Users, Award } from 'lucide-react';
import { TransitionLink } from './TransitionLink';

const About = () => {
    const stats = [
        { icon: <Users className="text-blue-500" size={32} />, value: '15k+', label: 'Pacjentów' },
        {
            icon: <Target className="text-rose-500" size={32} />,
            value: '20+',
            label: 'Lat Ekspertyzy',
        },
        {
            icon: <Award className="text-amber-500" size={32} />,
            value: '50+',
            label: 'Certyfikatów',
        },
    ];

    return (
        <section
            id="nasze-centrum"
            className="py-6 bg-slate-50 dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800"
        >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                    <div>
                        <div className="relative group mb-6 sm:mb-8">
                            {/* Layer 1: Glow effect */}
                            <div
                                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                    opacity: 'var(--glow-opacity, 0.35)',
                                }}
                            />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        <div className="relative z-10 space-y-3 text-center">
                                            {/* Decorative line */}
                                            <motion.div
                                                className="h-[2px] w-48 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                                    transformOrigin: 'center',
                                                }}
                                                initial={{ scaleX: 0, opacity: 0 }}
                                                whileInView={{ scaleX: 1, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: 0.9,
                                                    delay: 0.2,
                                                    ease: [0.22, 1, 0.36, 1],
                                                }}
                                            />

                                            <p className="font-sans text-xs sm:text-sm font-semibold text-slate-600 uppercase tracking-[0.08em]">
                                                O Klinice
                                            </p>

                                            <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                                                Art Medical Center
                                            </h3>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-48 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                                    transformOrigin: 'center',
                                                }}
                                                initial={{ scaleX: 0, opacity: 0 }}
                                                whileInView={{ scaleX: 1, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{
                                                    duration: 0.9,
                                                    delay: 0.35,
                                                    ease: [0.22, 1, 0.36, 1],
                                                }}
                                            />
                                        </div>

                                        {/* Shimmer effect inside panel */}
                                        <div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg mb-6 sm:mb-8 leading-relaxed">
                            Art Medical Center to nowoczesna klinika w sercu Szczecina, która od lat
                            wyznacza standardy w dziedzinie chirurgii plastycznej. Naszym
                            priorytetem jest bezpieczeństwo, komfort oraz naturalny efekt, który
                            wydobywa autentyczne piękno.
                        </p>

                        <div className="grid grid-cols-3 gap-4 sm:gap-8 mb-8 sm:mb-12">
                            {stats.map((stat, index) => (
                                <div
                                    key={index}
                                    className="flex flex-col items-center sm:items-start text-center sm:text-left"
                                >
                                    <div className="mb-2 sm:mb-4 text-primary">{stat.icon}</div>
                                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-1">
                                        {stat.value}
                                    </span>
                                    <span className="text-[10px] sm:text-xs text-slate-500 uppercase font-medium tracking-wide sm:tracking-widest leading-tight">
                                        {stat.label}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <TransitionLink
                            to="/nasze-centrum"
                            className="inline-flex items-center justify-center gap-3 px-6 sm:px-8 py-4 sm:py-4 bg-slate-900 dark:bg-primary text-white rounded-2xl font-medium text-sm sm:text-base hover:scale-105 active:scale-95 transition-all shadow-xl w-full sm:w-auto"
                        >
                            Poznaj naszą historię <span>→</span>
                        </TransitionLink>
                    </div>

                    <div className="relative">
                        <div className="absolute -inset-6 bg-primary/20 blur-[120px] rounded-[3rem]" />
                        <div className="relative w-full rounded-[2.5rem] overflow-hidden shadow-3xl border border-primary/15">
                            <div className="relative w-full pb-[56.25%] bg-black/40">
                                <iframe
                                    className="absolute inset-0 h-full w-full"
                                    src="https://www.youtube.com/embed/XbMxDeFye3Y?rel=0"
                                    title="Wideo Art Medical Center"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default About;
