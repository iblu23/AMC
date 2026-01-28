import { motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';

const News = () => {
    const newsItems = [
        {
            title: "Nowa technologia w liftingu twarzy",
            date: "15 Sty 2024",
            excerpt: "Wprowadzamy innowacyjną metodę Deep Plane, która zapewnia jeszcze bardziej naturalne rezultaty.",
            image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            title: "Otwarcie nowego gabinetu",
            date: "10 Sty 2024",
            excerpt: "Z radością informujemy o otwarciu dodatkowego gabinetu konsultacyjnego w naszej klinice.",
            image: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        },
        {
            title: "Nagroda dla Dr Śliwińskiego",
            date: "5 Sty 2024",
            excerpt: "Nasz główny chirurg otrzymał prestiżową nagrodę za wkład w rozwój chirurgii estetycznej.",
            image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
        }
    ];

    return (
        <section id="aktualnosci" className="py-6 bg-background text-primary">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
                    <div>
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-4xl md:text-5xl font-bold mb-4"
                        >
                            Aktualności
                        </motion.h2>
                        <div className="h-1 w-20 bg-gradient-purple rounded-full" />
                    </div>
                    <motion.a
                        href="#"
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="text-primary hover:text-primary/80 flex items-center gap-2 transition-colors"
                    >
                        Zobacz wszystkie <ArrowRight size={20} />
                    </motion.a>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {newsItems.map((item, index) => (
                        <motion.a
                            key={index}
                            href="#"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="group block bg-card rounded-3xl shadow-lg border border-primary/10 hover:border-primary/30 transition-colors"
                        >
                            <div className="relative overflow-hidden rounded-3xl aspect-[4/3] mb-6">
                                <img
                                    src={item.image}
                                    alt={item.title}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-60" />
                                <div className="absolute bottom-4 left-4 flex items-center gap-2 text-xs font-semibold bg-primary/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                                    <Calendar size={12} className="text-primary" />
                                    {item.date}
                                </div>
                            </div>
                            <h3 className="px-6 text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                                {item.title}
                            </h3>
                            <p className="px-6 text-[#5a4565] text-sm leading-relaxed mb-4">
                                {item.excerpt}
                            </p>
                            <span className="px-6 pb-6 text-sm font-medium text-primary flex items-center gap-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                                Czytaj więcej <ArrowRight size={16} />
                            </span>
                        </motion.a>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default News;
