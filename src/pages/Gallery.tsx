import GallerySection from '../components/Gallery';
import PageIntroBackground from '../components/PageIntroBackground';

const Gallery = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <GallerySection />
        </div>
    );
};

export default Gallery;
