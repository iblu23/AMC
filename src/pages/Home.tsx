import { useEffect } from 'react';
import Hero from '../components/Hero';
import News from '../components/News';
import FeaturedGallery from '../components/FeaturedGallery';
import AboutSection from '../components/AboutSection';
import FeaturedProcedures from '../components/FeaturedProcedures';
const Home = () => {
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

            <section data-bp="gallery-about" className="bg-transparent relative z-10" style={{ paddingTop: 'var(--section-gap-hero-gallery, 1rem)', paddingBottom: 'var(--section-gap-gallery-procedures, 0)' }}>
                <div className="w-full max-w-none mx-auto px-[36px] sm:px-[52px] lg:px-[68px]">
                    <div className="grid grid-cols-1 lg:grid-cols-[35%_65%] gap-6">
                        <div className="h-full">
                            <FeaturedGallery />
                        </div>
                        <div className="h-full">
                            <AboutSection />
                        </div>
                    </div>
                </div>
            </section>

            <div data-bp="featured-procedures" style={{ paddingBottom: 'var(--section-gap-procedures-news, 0)' }}>
                <FeaturedProcedures />
            </div>
            <div data-bp="news" style={{ paddingBottom: 'var(--section-gap-news-partners, 4rem)' }}>
                <News />
            </div>
        </div>
    );
};

export default Home;
