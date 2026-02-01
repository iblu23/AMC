import { Target, Users, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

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
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
                    <div>
                        <h2 className="text-xs sm:text-sm font-medium text-primary uppercase tracking-[0.25em] sm:tracking-[0.3em] mb-3 sm:mb-4">
                            Nasze Centrum
                        </h2>
                        <h3 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-6 sm:mb-8 leading-tight">
                            Pasja do Piękna, <br />
                            <span className="text-gradient">Oparta na Nauce</span>
                        </h3>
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

                        <Link
                            to="/nasze-centrum"
                            className="inline-flex items-center justify-center gap-3 px-6 sm:px-8 py-4 sm:py-4 bg-slate-900 dark:bg-primary text-white rounded-2xl font-medium text-sm sm:text-base hover:scale-105 active:scale-95 transition-all shadow-xl w-full sm:w-auto"
                        >
                            Poznaj naszą historię <span>→</span>
                        </Link>
                    </div>

                    <div className="relative">
                        <div className="absolute -inset-6 bg-primary/20 blur-[120px] rounded-[3rem]" />
                        <div className="relative w-full rounded-[2.5rem] overflow-hidden shadow-3xl border border-primary/15">
                            <div className="relative w-full pb-[56.25%] bg-black/40">
                                <iframe
                                    className="absolute inset-0 h-full w-full"
                                    src="https://www.youtube.com/embed/XbMxDeFye3Y?rel=0"
                                    title="Wideo Art Medical Center"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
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
