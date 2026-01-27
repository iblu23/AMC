import { motion } from 'framer-motion';
import { Target, Users, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

const About = () => {
    const stats = [
        { icon: <Users size={24} />, value: '15k+', label: 'Pacjentów' },
        { icon: <Target size={24} />, value: '20+', label: 'Lat Ekspertyzy' },
        { icon: <Award size={24} />, value: '50+', label: 'Certyfikatów' },
    ];

    return (
        <section id="nasze-centrum" className="py-24 bg-slate-50 dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <h2 className="text-sm font-bold text-primary uppercase tracking-[0.3em] mb-4">Nasze Centrum</h2>
                        <h3 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-8 leading-tight">
                            Pasja do Piękna, <br />
                            <span className="text-gradient">Oparta na Nauce</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-400 text-lg mb-8 leading-relaxed">
                            Art Medical Center to nowoczesna klinika w sercu Szczecina, która od lat wyznacza standardy w dziedzinie chirurgii plastycznej. Naszym priorytetem jest bezpieczeństwo, komfort oraz naturalny efekt, który wydobywa autentyczne piękno.
                        </p>

                        <div className="grid grid-cols-3 gap-8 mb-12">
                            {stats.map((stat, index) => (
                                <div key={index} className="flex flex-col">
                                    <div className="mb-4 text-primary">{stat.icon}</div>
                                    <span className="text-3xl font-black text-slate-900 dark:text-white mb-1">{stat.value}</span>
                                    <span className="text-xs text-slate-500 uppercase font-bold tracking-widest">{stat.label}</span>
                                </div>
                            ))}
                        </div>

                        <Link
                            to="/nasze-centrum"
                            className="inline-flex items-center gap-3 px-8 py-4 bg-slate-900 dark:bg-primary text-white rounded-2xl font-bold hover:scale-105 active:scale-95 transition-all shadow-xl"
                        >
                            Poznaj naszą historię <span>→</span>
                        </Link>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="relative"
                    >
                        <div className="absolute -inset-4 bg-primary/20 blur-[100px] rounded-[3rem]" />
                        <div className="grid grid-cols-2 gap-4 relative">
                            <img
                                src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"
                                alt="Klinika 1"
                                className="rounded-[2rem] shadow-2xl h-80 w-full object-cover translate-y-8"
                            />
                            <img
                                src="https://images.unsplash.com/photo-1516549655169-df83a0774514?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80"
                                alt="Klinika 2"
                                className="rounded-[2rem] shadow-2xl h-80 w-full object-cover"
                            />
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default About;
