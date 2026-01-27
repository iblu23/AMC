import { motion } from 'framer-motion';
import { Shield, Sparkles, HeartPulse, Microscope } from 'lucide-react';
import { Link } from 'react-router-dom';

const Services = () => {
    const services = [
        {
            icon: <Shield className="text-blue-500" />,
            title: 'Chirurgia Plastyczna',
            description: 'Modelowanie sylwetki, korekta twarzy i zabiegi rekonstrukcyjne na najwyższym poziomie.',
            color: 'blue'
        },
        {
            icon: <Sparkles className="text-purple-500" />,
            title: 'Medycyna Estetyczna',
            description: 'Rewitalizacja skóry, redukcja zmarszczek i modelowanie ust przy użyciu najlepszych preparatów.',
            color: 'purple'
        },
        {
            icon: <HeartPulse className="text-rose-500" />,
            title: 'Kosmetologia Hi-Tech',
            description: 'Innowacyjne terapie laserowe i zabiegi ujędrniające z wykorzystaniem najnowszych technologii.',
            color: 'rose'
        },
        {
            icon: <Microscope className="text-emerald-500" />,
            title: 'Dermatologia',
            description: 'Kompleksowa diagnostyka skóry i skuteczne leczenie schorzeń dermatologicznych.',
            color: 'emerald'
        }
    ];

    return (
        <section id="uslugi" className="py-24 bg-white dark:bg-slate-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
                    <div className="max-w-2xl">
                        <h2 className="text-sm font-bold text-primary uppercase tracking-[0.3em] mb-4">Nasza Oferta</h2>
                        <h3 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white leading-tight">
                            Kompleksowe podejście do <br />
                            <span className="text-gradient">Twojego Piękna</span>
                        </h3>
                    </div>
                    <Link to="/zabiegi" className="px-8 py-4 bg-slate-100 dark:bg-slate-900 dark:text-white rounded-2xl font-bold hover:bg-primary hover:text-white transition-all">
                        Wszystkie Zabiegi
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {services.map((service, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="group p-10 rounded-[2.5rem] bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-primary/30 dark:hover:border-primary/30 hover:scale-[1.03] transition-all duration-300"
                        >
                            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 shadow-xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                                {service.icon}
                            </div>
                            <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">{service.title}</h4>
                            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-8">
                                {service.description}
                            </p>
                            <Link to="/zabiegi" className="flex items-center gap-2 text-primary font-bold group-hover:gap-4 transition-all">
                                Dowiedz się więcej <span>→</span>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Services;
