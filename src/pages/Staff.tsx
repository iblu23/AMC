import { motion } from 'framer-motion';

const StaffPage = () => {
    const specialists = [
        {
            name: 'Dr n. med. Jan Kowalski',
            role: 'Chirurg Plastyczny',
            image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            bio: 'Specjalista z ponad 20-letnim doświadczeniem w chirurgii rekonstrukcyjnej i estetycznej.'
        },
        {
            name: 'Lek. med. Anna Nowak',
            role: 'Medycyna Estetyczna',
            image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            bio: 'Ekspertka w dziedzinie nieinwazyjnych metod odmładzania i rewitalizacji skóry.'
        },
        {
            name: 'Dr n. med. Paweł Wiśniewski',
            role: 'Dermatolog',
            image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            bio: 'Specjalizuje się w diagnostyce zmian skórnych oraz laseroterapii dermatologicznej.'
        },
        {
            name: 'Mgr Maria Lewandowska',
            role: 'Kosmetolog',
            image: 'https://images.unsplash.com/photo-1559839734-2b71f1e59816?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            bio: 'Pasjonatka nowoczesnej kosmetologii i terapii łączonych w pielęgnacji cery.'
        }
    ];

    return (
        <div className="pt-32 pb-24 min-h-screen bg-white dark:bg-slate-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white mb-6">
                        Nasz <span className="text-gradient">Zespół</span>
                    </h1>
                    <p className="text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
                        Poznaj naszych ekspertów, dla których praca jest pasją, a bezpieczeństwo pacjenta najwyższą wartością.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {specialists.map((member, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                            className="group relative overflow-hidden rounded-3xl bg-slate-100 dark:bg-slate-900 shadow-lg"
                        >
                            <img
                                src={member.image}
                                alt={member.name}
                                className="w-full h-80 object-cover grayscale group-hover:grayscale-0 transition-all duration-500 transform group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-6">
                                <h3 className="text-white font-bold text-xl">{member.name}</h3>
                                <p className="text-primary font-medium mb-2">{member.role}</p>
                                <p className="text-gray-300 text-sm">{member.bio}</p>
                            </div>
                            <div className="p-6 bg-white dark:bg-slate-900 group-hover:hidden">
                                <h3 className="text-slate-900 dark:text-white font-bold text-xl">{member.name}</h3>
                                <p className="text-primary font-medium">{member.role}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default StaffPage;
