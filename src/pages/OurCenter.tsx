import OurCenterContent from '../components/OurCenterContent';
import Services from '../components/Services';
import Testimonials from '../components/Testimonials';
import News from '../components/News';

const OurCenter = () => {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen">
            <div className="mb-10">
                <OurCenterContent />
            </div>
            <Services />
            <Testimonials />
            <News />
        </div>
    );
};

export default OurCenter;
