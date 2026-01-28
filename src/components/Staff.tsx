import { motion } from 'framer-motion';

const Staff = () => {
    const team = [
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
        <section id="zespol" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-6">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-5xl font-normal text-primary mb-4"
                    >
                        Nasz <span className="text-primary">Zespół</span>
                    </motion.h2>
                    <div className="h-1 w-20 bg-gradient-purple mx-auto rounded-full mb-6" />
                    <p className="text-[#5a4565] max-w-2xl mx-auto">
                        Poznaj naszych ekspertów, którzy z pasją dbają o Twoje zdrowie i wygląd.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    {team.map((member, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                            className="group"
                        >
                            <div className="relative overflow-hidden rounded-3xl aspect-[3/4] mb-6 shadow-xl border border-primary/10 bg-card">
                                <img
                                    src={member.image}
                                    alt={member.name}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-8">
                                    <p className="text-white text-sm leading-relaxed">
                                        {member.desc}
                                    </p>
                                </div>
                            </div>
                            <h3 className="text-xl font-normal text-primary mb-1">{member.name}</h3>
                            <p className="text-[#5a4565] font-medium">{member.role}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Staff;
