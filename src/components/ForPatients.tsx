import { motion } from 'framer-motion';
import { ClipboardList, Bed, Coffee, CreditCard } from 'lucide-react';

const ForPatients = () => {
    const info = [
        {
            icon: <ClipboardList size={32} />,
            title: "Przygotowanie",
            desc: "Dowiedz się jak przygotować się do pierwszej wizyty i planowanego zabiegu."
        },
        {
            icon: <Bed size={32} />,
            title: "Rekonwalescencja",
            desc: "Wskazówki dotyczące opieki pooperacyjnej dla szybkiego i bezpiecznego powrotu do formy."
        },
        {
            icon: <Coffee size={32} />,
            title: "Pobyt w Klinice",
            desc: "Zapewniamy najwyższy standard opieki i komfortowy pobyt w naszych apartamentach."
        },
        {
            icon: <CreditCard size={32} />,
            title: "Finansowanie",
            desc: "Oferujemy dogodne systemy ratalne dopasowane do Twoich potrzeb."
        }
    ];

    return (
        <section id="dla-pacjentow" className="py-24 bg-purple-light relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-5xl font-bold text-primary mb-4"
                    >
                        Niezbędnik <span className="text-primary">Pacjenta</span>
                    </motion.h2>
                    <div className="h-1 w-20 bg-gradient-purple mx-auto rounded-full mb-6" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {info.map((item, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white p-8 rounded-3xl shadow-lg border border-purple-100 hover:border-primary transition-colors text-center"
                        >
                            <div className="w-16 h-16 bg-purple-50 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                                {item.icon}
                            </div>
                            <h3 className="text-xl font-bold text-primary mb-4">{item.title}</h3>
                            <p className="text-purple-700 text-sm">{item.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ForPatients;
