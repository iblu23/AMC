import { memo, useEffect } from 'react';
import Hero from '../components/Hero';
import News from '../components/News';
import FeaturedGallery from '../components/FeaturedGallery';
import AboutSection from '../components/AboutSection';
import FeaturedProcedures from '../components/FeaturedProcedures';

const Home = memo(() => {
    // Scroll to hero section on page reload
    useEffect(() => {
        const heroElement = document.getElementById('start');
        if (heroElement) {
            heroElement.scrollIntoView({ behavior: 'smooth' });
        }
    }, []);

    return (
        <div className="pt-0">
            {/* Hero Section */}
            <Hero />

            <section className="py-4 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <FeaturedGallery />
                        <AboutSection />
                    </div>
                </div>
            </section>

            <FeaturedProcedures />
            <News />
        </div>
    );
});

Home.displayName = 'Home';

export default Home;
