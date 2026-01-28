import OurCenterContent from '../components/OurCenterContent';
import Services from '../components/Services';
import Testimonials from '../components/Testimonials';
import News from '../components/News';

const OurCenter = () => {
    return (
        <div className="pt-32 pb-24 space-y-12 bg-background min-h-screen">
            <OurCenterContent />
            <Services />
            <Testimonials />
            <News />
        </div>
    );
};

export default OurCenter;
