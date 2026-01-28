import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';

const Contact = () => {
    return (
        <section id="kontakt" className="py-6 bg-background relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-5xl font-bold text-primary mb-4"
                    >
                        Bądźmy w <span className="text-primary">Kontakcie</span>
                    </motion.h2>
                    <div className="h-1 w-20 bg-gradient-purple mx-auto rounded-full mb-6" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="bg-card/80 dark:bg-card/60 p-12 rounded-3xl shadow-xl border border-primary/10"
                    >
                        <h3 className="text-2xl font-bold text-primary mb-8">Informacje Kontaktowe</h3>
                        <div className="space-y-8">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-card/90 text-primary rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                                    <MapPin size={24} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">Adres</p>
                                    <p className="text-[#5a4565]">ul. Więckowskiego 1b/3, 70-411 Szczecin</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-card/90 text-primary rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                                    <Phone size={24} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">Telefon</p>
                                    <p className="text-[#5a4565]">+48 91 488 44 44</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-card/90 text-primary rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                                    <Mail size={24} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">Email</p>
                                    <p className="text-[#5a4565]">info@artmedicalcenter.eu</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-card/90 text-primary rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
                                    <Clock size={24} />
                                </div>
                                <div>
                                    <p className="font-bold text-primary">Godziny Otwarcia</p>
                                    <p className="text-[#5a4565]">Pon - Pt: 09:00 - 20:00</p>
                                    <p className="text-[#5a4565]">Soboty: 10:00 - 15:00</p>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                    >
                        <form className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <input type="text" placeholder="Imię i Nazwisko" className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors" />
                                <input type="email" placeholder="Email" className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors" />
                            </div>
                            <input type="text" placeholder="Temat" className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors" />
                            <textarea placeholder="Wiadomość" rows={5} className="w-full px-6 py-4 rounded-2xl bg-card border border-primary/10 focus:border-primary outline-none transition-colors resize-none"></textarea>
                            <button className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-lg shadow-primary/20 hover:shadow-xl transition-all hover:scale-[1.02]">
                                Wyślij Wiadomość
                            </button>
                        </form>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default Contact;
